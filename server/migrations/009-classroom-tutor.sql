-- Immutable published content, opaque jobs and private teacher audit trails.
CREATE TABLE public.classroom_tutor_activities (
 room_id uuid NOT NULL REFERENCES public.classroom_rooms(id) ON DELETE CASCADE, id uuid NOT NULL,
 version integer NOT NULL CHECK(version>0), revision integer NOT NULL CHECK(revision>0),
 enabled boolean NOT NULL DEFAULT false, definition jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(room_id,id), UNIQUE(room_id,version)
);
CREATE UNIQUE INDEX classroom_tutor_enabled ON public.classroom_tutor_activities(room_id) WHERE enabled;
CREATE TABLE public.classroom_tutor_sessions (
 room_id uuid NOT NULL, id uuid NOT NULL, activity_id uuid NOT NULL,
 participant_id uuid, group_id uuid, attempt integer NOT NULL CHECK(attempt BETWEEN 1 AND 2),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0), question_index integer NOT NULL DEFAULT 0 CHECK(question_index BETWEEN 0 AND 4),
 questions_used integer NOT NULL DEFAULT 0 CHECK(questions_used BETWEEN 0 AND 5),
 status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','COMPLETED','QUESTION_LIMIT','ENDED')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(room_id,id),
 FOREIGN KEY(room_id,activity_id) REFERENCES public.classroom_tutor_activities(room_id,id) ON DELETE CASCADE,
 FOREIGN KEY(room_id,participant_id) REFERENCES public.classroom_participants(room_id,id) ON DELETE CASCADE,
 FOREIGN KEY(room_id,group_id) REFERENCES public.classroom_groups(room_id,id) ON DELETE CASCADE,
 UNIQUE(room_id,id,activity_id),
 UNIQUE NULLS NOT DISTINCT(room_id,activity_id,participant_id,group_id,attempt),
 CHECK(num_nonnulls(participant_id,group_id)=1)
);
CREATE INDEX classroom_tutor_session_participant ON public.classroom_tutor_sessions(room_id,participant_id);
CREATE INDEX classroom_tutor_session_group ON public.classroom_tutor_sessions(room_id,group_id);
CREATE TABLE public.classroom_tutor_jobs (
 room_id uuid NOT NULL REFERENCES public.classroom_rooms(id) ON DELETE CASCADE, id uuid NOT NULL,
 activity_id uuid, session_id uuid, participant_id uuid, question_id uuid,
 question_index integer CHECK(question_index BETWEEN 0 AND 4), session_revision integer,
 kind text NOT NULL CHECK(kind IN ('assess','reference','transcribe')),
 state text NOT NULL CHECK(state IN ('QUEUED','RUNNING','COMPLETED','FAILED','CANCELLED','EXPIRED')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0), schema_version integer NOT NULL DEFAULT 1 CHECK(schema_version=1),
 provider_id text NOT NULL, model text NOT NULL, answer text, media_id uuid, transcription_job_id uuid,
 result jsonb, failure text, input_tokens integer CHECK(input_tokens>=0), output_tokens integer CHECK(output_tokens>=0),
 estimated_microusd bigint CHECK(estimated_microusd>=0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), deadline timestamptz NOT NULL, finished_at timestamptz,
 PRIMARY KEY(room_id,id),
 FOREIGN KEY(room_id,session_id,activity_id) REFERENCES public.classroom_tutor_sessions(room_id,id,activity_id) ON DELETE CASCADE,
 FOREIGN KEY(room_id,participant_id) REFERENCES public.classroom_participants(room_id,id) ON DELETE CASCADE,
 CHECK((kind='reference' AND session_id IS NULL AND participant_id IS NULL AND question_id IS NULL)
   OR (kind<>'reference' AND session_id IS NOT NULL AND activity_id IS NOT NULL AND participant_id IS NOT NULL AND question_id IS NOT NULL AND question_index IS NOT NULL AND session_revision IS NOT NULL)),
 CHECK((kind='assess')=(answer IS NOT NULL)), CHECK((kind='transcribe')=(media_id IS NOT NULL)),
 CHECK((state='COMPLETED')=(result IS NOT NULL))
);
CREATE INDEX classroom_tutor_jobs_session ON public.classroom_tutor_jobs(room_id,session_id,created_at DESC);
CREATE INDEX classroom_tutor_jobs_participant ON public.classroom_tutor_jobs(room_id,participant_id);
CREATE INDEX classroom_tutor_jobs_busy ON public.classroom_tutor_jobs(room_id,deadline) WHERE state IN ('QUEUED','RUNNING');
CREATE TABLE public.classroom_tutor_reviews (
 room_id uuid NOT NULL, job_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
 teacher_id uuid NOT NULL REFERENCES public.classroom_users(id),
 decision text NOT NULL CHECK(decision IN ('approve','reject','revise')),
 criterion_met boolean NOT NULL, feedback text NOT NULL, reason text NOT NULL, released boolean NOT NULL,
 reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(room_id,job_id,revision),
 FOREIGN KEY(room_id,job_id) REFERENCES public.classroom_tutor_jobs(room_id,id) ON DELETE CASCADE
);
CREATE INDEX classroom_tutor_reviews_teacher ON public.classroom_tutor_reviews(teacher_id);

DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['classroom_tutor_activities','classroom_tutor_sessions','classroom_tutor_jobs','classroom_tutor_reviews'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY tutor_teacher ON public.%I FOR ALL TO lessonboard_app USING (public.classroom_teacher_owns(room_id)) WITH CHECK (public.classroom_teacher_owns(room_id))',t);
  EXECUTE format('CREATE POLICY tutor_owner ON public.%I FOR ALL TO %I USING (true) WITH CHECK (true)',t,current_user);
 END LOOP;
END $$;
GRANT SELECT,INSERT,UPDATE (enabled,revision) ON public.classroom_tutor_activities TO lessonboard_app;
GRANT SELECT,INSERT,UPDATE (revision,question_index,questions_used,status) ON public.classroom_tutor_sessions TO lessonboard_app;
GRANT SELECT,INSERT,UPDATE (state,revision,result,failure,finished_at,input_tokens,output_tokens,estimated_microusd) ON public.classroom_tutor_jobs TO lessonboard_app;
GRANT SELECT,INSERT ON public.classroom_tutor_reviews TO lessonboard_app;

-- UTC daily reservations, including ambiguous timeouts. No content or identities
-- other than scoped owner/room IDs; no refund on error. Expired days are pruned on use.
CREATE TABLE public.classroom_tutor_budget (
 day date NOT NULL, dimension text NOT NULL, target uuid NOT NULL,
 reservations integer NOT NULL CHECK(reservations BETWEEN 1 AND 120), PRIMARY KEY(day,dimension,target)
);
REVOKE ALL ON public.classroom_tutor_budget FROM PUBLIC,lessonboard_app;
CREATE FUNCTION public.classroom_tutor_reserve(target_room uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 today date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
 owner_id uuid := public.classroom_scope('actor_id')::uuid;
 global_id uuid := '00000000-0000-0000-0000-000000000000';
BEGIN
 IF target_room IS DISTINCT FROM public.classroom_scope('room_id')::uuid OR NOT public.classroom_teacher_owns(target_room) THEN RETURN false; END IF;
 DELETE FROM public.classroom_tutor_budget WHERE day < today - 1;
 -- All callers take the same global -> teacher -> room counter order.
 BEGIN
  INSERT INTO public.classroom_tutor_budget AS b VALUES(today,'global',global_id,1)
  ON CONFLICT(day,dimension,target) DO UPDATE SET reservations=b.reservations+1 WHERE b.reservations<120;
  IF NOT FOUND THEN RAISE SQLSTATE 'P0002'; END IF;
  INSERT INTO public.classroom_tutor_budget AS b VALUES(today,'teacher',owner_id,1)
  ON CONFLICT(day,dimension,target) DO UPDATE SET reservations=b.reservations+1 WHERE b.reservations<40;
  IF NOT FOUND THEN RAISE SQLSTATE 'P0002'; END IF;
  INSERT INTO public.classroom_tutor_budget AS b VALUES(today,'room',target_room,1)
  ON CONFLICT(day,dimension,target) DO UPDATE SET reservations=b.reservations+1 WHERE b.reservations<20;
  IF NOT FOUND THEN RAISE SQLSTATE 'P0002'; END IF;
 EXCEPTION WHEN SQLSTATE 'P0002' THEN RETURN false;
 END;
 RETURN true;
END $$;
CREATE FUNCTION public.classroom_tutor_usage(target_room uuid) RETURNS integer
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce((SELECT reservations FROM public.classroom_tutor_budget
   WHERE day=(statement_timestamp() AT TIME ZONE 'UTC')::date AND dimension='room' AND target=target_room
    AND target_room=public.classroom_scope('room_id')::uuid AND public.classroom_teacher_owns(target_room)),0)
$$;
REVOKE ALL ON FUNCTION public.classroom_tutor_reserve(uuid),public.classroom_tutor_usage(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.classroom_tutor_reserve(uuid),public.classroom_tutor_usage(uuid) TO lessonboard_app;

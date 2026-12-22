-- Additive S11 tables. Published public content and private keys are physically separate.
CREATE TABLE public.classroom_quiz_drafts (
 room_id uuid NOT NULL REFERENCES public.classroom_rooms(id), id uuid NOT NULL,
 revision integer NOT NULL CHECK(revision>0), definition jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT statement_timestamp(), PRIMARY KEY(room_id,id)
);
CREATE TABLE public.classroom_quiz_versions (
 room_id uuid NOT NULL REFERENCES public.classroom_rooms(id), id uuid NOT NULL,
 quiz_id uuid NOT NULL, version integer NOT NULL CHECK(version>0), public_definition jsonb NOT NULL,
 published_at timestamptz NOT NULL DEFAULT statement_timestamp(), PRIMARY KEY(room_id,id), UNIQUE(room_id,quiz_id,version)
);
CREATE TABLE public.classroom_quiz_version_keys (
 room_id uuid NOT NULL,id uuid NOT NULL,definition jsonb NOT NULL,PRIMARY KEY(room_id,id),
 FOREIGN KEY(room_id,id) REFERENCES public.classroom_quiz_versions(room_id,id)
);
CREATE TABLE public.classroom_quiz_sessions (
 room_id uuid NOT NULL REFERENCES public.classroom_rooms(id), id uuid NOT NULL,version_id uuid NOT NULL,header jsonb NOT NULL,
 state text NOT NULL CHECK(state IN ('DRAFT','LOBBY','RUNNING','LOCKED','FINISHED','REVIEWED')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0), epoch integer NOT NULL DEFAULT 1 CHECK(epoch>0),
 duration_seconds integer NOT NULL CHECK(duration_seconds BETWEEN 0 AND 14400), deadline timestamptz,
 results_released boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 PRIMARY KEY(room_id,id), FOREIGN KEY(room_id,version_id) REFERENCES public.classroom_quiz_versions(room_id,id),
 CHECK(state NOT IN ('RUNNING','LOCKED','FINISHED','REVIEWED') OR duration_seconds=0 OR deadline IS NOT NULL),
 CHECK(NOT results_released OR state='REVIEWED')
);
CREATE INDEX classroom_quiz_session_version ON public.classroom_quiz_sessions(room_id,version_id);
CREATE UNIQUE INDEX classroom_quiz_one_active ON public.classroom_quiz_sessions(room_id) WHERE state IN ('DRAFT','LOBBY','RUNNING','LOCKED');
CREATE TABLE public.classroom_quiz_attempts (
 room_id uuid NOT NULL,session_id uuid NOT NULL,participant_id uuid NOT NULL,id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT statement_timestamp(),PRIMARY KEY(room_id,session_id,participant_id),UNIQUE(room_id,id),
 FOREIGN KEY(room_id,session_id) REFERENCES public.classroom_quiz_sessions(room_id,id),
 FOREIGN KEY(room_id,participant_id) REFERENCES public.classroom_participants(room_id,id)
);
CREATE INDEX classroom_quiz_attempt_participant ON public.classroom_quiz_attempts(room_id,participant_id);
CREATE TABLE public.classroom_quiz_answers (
 room_id uuid NOT NULL,id uuid NOT NULL,attempt_id uuid NOT NULL,session_id uuid NOT NULL,participant_id uuid NOT NULL,
 question_id uuid NOT NULL,revision integer NOT NULL CHECK(revision>0),answer jsonb NOT NULL,receipt_id uuid NOT NULL,
 accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(room_id,id),
 UNIQUE(room_id,session_id,participant_id,question_id,revision),
 FOREIGN KEY(room_id,session_id,participant_id) REFERENCES public.classroom_quiz_attempts(room_id,session_id,participant_id),
 FOREIGN KEY(room_id,attempt_id) REFERENCES public.classroom_quiz_attempts(room_id,id)
);
CREATE INDEX classroom_quiz_answer_attempt ON public.classroom_quiz_answers(room_id,attempt_id);
CREATE TABLE public.classroom_quiz_grades (
 room_id uuid NOT NULL,answer_id uuid NOT NULL,session_id uuid NOT NULL,participant_id uuid NOT NULL,
 points numeric(10,3),max_points numeric(10,3) NOT NULL CHECK(max_points>=0),correct boolean,
 status text NOT NULL CHECK(status IN ('scored','ungraded')),revision integer NOT NULL CHECK(revision>=0),
 comment text NOT NULL CHECK(char_length(comment)<=2000),PRIMARY KEY(room_id,answer_id),
 FOREIGN KEY(room_id,answer_id) REFERENCES public.classroom_quiz_answers(room_id,id),
 FOREIGN KEY(room_id,session_id) REFERENCES public.classroom_quiz_sessions(room_id,id),
 FOREIGN KEY(room_id,participant_id) REFERENCES public.classroom_participants(room_id,id),
 CHECK((status='ungraded' AND points IS NULL) OR (status='scored' AND points>=0 AND points<=max_points))
);
CREATE INDEX classroom_quiz_grade_scope ON public.classroom_quiz_grades(room_id,session_id,participant_id);
CREATE INDEX classroom_quiz_grade_participant ON public.classroom_quiz_grades(room_id,participant_id);
CREATE TABLE public.classroom_quiz_grade_audit (
 room_id uuid NOT NULL,id uuid NOT NULL,answer_id uuid NOT NULL,teacher_id uuid NOT NULL REFERENCES public.classroom_users(id),
 revision integer NOT NULL,points numeric(10,3) NOT NULL,comment text NOT NULL,reason text NOT NULL CHECK(char_length(reason) BETWEEN 1 AND 1000),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(room_id,id),UNIQUE(room_id,answer_id,revision),
 FOREIGN KEY(room_id,answer_id) REFERENCES public.classroom_quiz_answers(room_id,id)
);
CREATE INDEX classroom_quiz_grade_audit_teacher ON public.classroom_quiz_grade_audit(teacher_id);
CREATE TABLE public.classroom_predictions (
 room_id uuid NOT NULL REFERENCES public.classroom_rooms(id),id uuid NOT NULL,round integer NOT NULL CHECK(round>0),
 revision integer NOT NULL CHECK(revision>0),prompt text NOT NULL CHECK(char_length(prompt) BETWEEN 1 AND 2000),options jsonb NOT NULL,
 state text NOT NULL CHECK(state IN ('DRAFT','OPEN','LOCKED','REVEALED')),observation text NOT NULL DEFAULT '' CHECK(char_length(observation)<=2000),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp(),PRIMARY KEY(room_id,id),UNIQUE(room_id,id,round)
);
CREATE TABLE public.classroom_prediction_votes (
 room_id uuid NOT NULL,prediction_id uuid NOT NULL,round integer NOT NULL,participant_id uuid NOT NULL,
 option_id uuid NOT NULL,revision integer NOT NULL CHECK(revision>0),receipt_id uuid NOT NULL,accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(room_id,prediction_id,round,participant_id),
 FOREIGN KEY(room_id,prediction_id) REFERENCES public.classroom_predictions(room_id,id),
 FOREIGN KEY(room_id,participant_id) REFERENCES public.classroom_participants(room_id,id)
);
CREATE INDEX classroom_prediction_voter ON public.classroom_prediction_votes(room_id,participant_id);
CREATE TABLE public.classroom_prediction_manual (
 room_id uuid NOT NULL,prediction_id uuid NOT NULL,round integer NOT NULL,counts jsonb NOT NULL,
 PRIMARY KEY(room_id,prediction_id,round),FOREIGN KEY(room_id,prediction_id) REFERENCES public.classroom_predictions(room_id,id)
);
CREATE TABLE public.classroom_prediction_results (
 room_id uuid NOT NULL,prediction_id uuid NOT NULL,round integer NOT NULL,tally jsonb NOT NULL,
 PRIMARY KEY(room_id,prediction_id,round),FOREIGN KEY(room_id,prediction_id) REFERENCES public.classroom_predictions(room_id,id)
);
DO $$ DECLARE relation text; BEGIN
 FOREACH relation IN ARRAY ARRAY['quiz_drafts','quiz_versions','quiz_version_keys','quiz_sessions','quiz_attempts','quiz_answers','quiz_grades','quiz_grade_audit','predictions','prediction_votes','prediction_manual','prediction_results'] LOOP
  EXECUTE format('ALTER TABLE public.classroom_%I ENABLE ROW LEVEL SECURITY',relation);
  EXECUTE format('ALTER TABLE public.classroom_%I FORCE ROW LEVEL SECURITY',relation);
  EXECUTE format('CREATE POLICY s11_teacher ON public.classroom_%I FOR ALL TO lessonboard_app USING(public.classroom_teacher_owns(room_id)) WITH CHECK(public.classroom_teacher_owns(room_id))',relation);
  EXECUTE format('CREATE POLICY s11_owner ON public.classroom_%I FOR ALL TO %I USING(true) WITH CHECK(true)',relation,current_user);
 END LOOP;
END $$;
-- All mutations are performed by the trusted server under the verified room owner
-- after actor authorization and the existing shared room lock. Participants have SELECT only.
GRANT SELECT,INSERT,UPDATE,DELETE ON public.classroom_quiz_drafts TO lessonboard_app;
GRANT SELECT,INSERT ON public.classroom_quiz_versions,public.classroom_quiz_version_keys,public.classroom_quiz_answers,public.classroom_quiz_grade_audit TO lessonboard_app;
GRANT SELECT,INSERT,UPDATE ON public.classroom_quiz_sessions,public.classroom_quiz_attempts,public.classroom_quiz_grades,
 public.classroom_predictions,public.classroom_prediction_votes,public.classroom_prediction_manual,public.classroom_prediction_results TO lessonboard_app;
CREATE POLICY s11_session_public ON public.classroom_quiz_sessions FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND state<>'DRAFT');
CREATE POLICY s11_version_public ON public.classroom_quiz_versions FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND EXISTS(SELECT 1 FROM public.classroom_quiz_sessions s WHERE s.room_id=classroom_quiz_versions.room_id AND s.version_id=classroom_quiz_versions.id AND s.state NOT IN ('DRAFT','LOBBY')));
CREATE POLICY s11_attempt_self ON public.classroom_quiz_attempts FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND participant_id=public.classroom_scope('actor_id')::uuid);
CREATE POLICY s11_answer_self ON public.classroom_quiz_answers FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND participant_id=public.classroom_scope('actor_id')::uuid);
CREATE POLICY s11_grade_release ON public.classroom_quiz_grades FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND participant_id=public.classroom_scope('actor_id')::uuid AND EXISTS(SELECT 1 FROM public.classroom_quiz_sessions s WHERE s.room_id=classroom_quiz_grades.room_id AND s.id=classroom_quiz_grades.session_id AND s.results_released));
CREATE POLICY s11_prediction_public ON public.classroom_predictions FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND state<>'DRAFT');
CREATE POLICY s11_vote_self ON public.classroom_prediction_votes FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND participant_id=public.classroom_scope('actor_id')::uuid);
CREATE POLICY s11_prediction_release ON public.classroom_prediction_results FOR SELECT TO lessonboard_app USING(public.classroom_s10_participant(room_id) AND EXISTS(SELECT 1 FROM public.classroom_predictions p WHERE p.room_id=classroom_prediction_results.room_id AND p.id=classroom_prediction_results.prediction_id AND p.round=classroom_prediction_results.round AND p.state='REVEALED'));

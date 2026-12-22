ALTER TABLE public.classroom_rooms
  ADD COLUMN s12_privacy text NOT NULL DEFAULT 'full' CHECK(s12_privacy IN ('full','short','group','alias')),
  ADD COLUMN s12_data_revision integer NOT NULL DEFAULT 0 CHECK(s12_data_revision>=0),
  ADD COLUMN s12_deletion_requested_at timestamptz;
GRANT UPDATE(s12_privacy,s12_data_revision,s12_deletion_requested_at) ON public.classroom_rooms TO lessonboard_app;

ALTER TABLE public.classroom_tasks ADD COLUMN sources_required boolean NOT NULL DEFAULT false;
GRANT UPDATE(sources_required) ON public.classroom_tasks TO lessonboard_app;
ALTER TABLE public.classroom_products ADD COLUMN source_note text NOT NULL DEFAULT '' CHECK(char_length(source_note)<=1000);
GRANT INSERT(source_note) ON public.classroom_products TO lessonboard_app;

-- Retain only the identifiers, request key, state and timestamps after purge; no title or content.
CREATE TABLE public.classroom_room_deletions (
  room_id uuid PRIMARY KEY,
  owner_id uuid NOT NULL,
  request_key uuid NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  completed_at timestamptz
);
CREATE INDEX classroom_room_deletion_queue ON public.classroom_room_deletions(requested_at,room_id) WHERE completed_at IS NULL;
ALTER TABLE public.classroom_room_deletions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_room_deletions FORCE ROW LEVEL SECURITY;
CREATE POLICY s12_room_deletion_teacher ON public.classroom_room_deletions FOR SELECT TO lessonboard_app
  USING(public.classroom_scope('actor')='teacher' AND owner_id=public.classroom_scope('actor_id')::uuid);
CREATE POLICY s12_room_deletion_insert ON public.classroom_room_deletions FOR INSERT TO lessonboard_app
  WITH CHECK(public.classroom_teacher_owns(room_id) AND owner_id=public.classroom_scope('actor_id')::uuid AND completed_at IS NULL);
CREATE POLICY s12_room_deletion_owner ON public.classroom_room_deletions FOR ALL TO CURRENT_USER USING(true) WITH CHECK(true);
GRANT SELECT, INSERT(room_id,owner_id,request_key) ON public.classroom_room_deletions TO lessonboard_app;

CREATE FUNCTION public.classroom_s12_before_room_state() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF (NEW.state IS DISTINCT FROM OLD.state AND NEW.state IN ('ended','archived')) OR
     (OLD.s12_deletion_requested_at IS NULL AND NEW.s12_deletion_requested_at IS NOT NULL) THEN
    UPDATE public.classroom_room_invitations SET revoked_at=statement_timestamp()
       WHERE room_id=NEW.id AND revoked_at IS NULL;
    UPDATE public.classroom_participant_sessions SET revoked_at=statement_timestamp()
       WHERE room_id=NEW.id AND revoked_at IS NULL;
    UPDATE public.classroom_capture_grants SET revoked_at=statement_timestamp()
       WHERE room_id=NEW.id AND revoked_at IS NULL;
    UPDATE public.classroom_tutor_jobs SET state='CANCELLED', finished_at=clock_timestamp(), failure='cancelled',revision=revision+1
       WHERE room_id=NEW.id AND state IN ('QUEUED','RUNNING');
  END IF;
  IF OLD.s12_deletion_requested_at IS NOT NULL AND
     (NEW.state<>'archived' OR NEW.s12_deletion_requested_at IS DISTINCT FROM OLD.s12_deletion_requested_at) THEN
    RAISE EXCEPTION 'Room deletion is irreversible' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- The definer already owns participant sessions and S10 capture data. Invitation
-- rows have forced RLS and need a narrow owner policy when invoked by this trigger.
CREATE POLICY s12_invitation_trigger_owner ON public.classroom_room_invitations FOR UPDATE TO CURRENT_USER USING(true) WITH CHECK(true);
CREATE POLICY s12_invitation_trigger_read ON public.classroom_room_invitations FOR SELECT TO CURRENT_USER USING(true);
REVOKE ALL ON FUNCTION public.classroom_s12_before_room_state() FROM PUBLIC;
CREATE TRIGGER classroom_s12_room_state BEFORE UPDATE OF state,s12_deletion_requested_at ON public.classroom_rooms
  FOR EACH ROW EXECUTE FUNCTION public.classroom_s12_before_room_state();

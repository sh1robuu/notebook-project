CREATE TABLE public.classroom_assessment_drafts (
  room_id uuid NOT NULL REFERENCES public.classroom_rooms(id) ON DELETE CASCADE,
  id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  criteria jsonb NOT NULL CHECK (jsonb_typeof(criteria)='array' AND jsonb_array_length(criteria) BETWEEN 3 AND 5),
  PRIMARY KEY(room_id,id)
);
CREATE TABLE public.classroom_assessment_versions (
  room_id uuid NOT NULL,
  id uuid NOT NULL,
  rubric_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  source_revision integer NOT NULL CHECK (source_revision > 0),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  criteria jsonb NOT NULL CHECK (jsonb_typeof(criteria)='array' AND jsonb_array_length(criteria) BETWEEN 3 AND 5),
  PRIMARY KEY(room_id,id),
  UNIQUE(room_id,rubric_id,version),
  UNIQUE(room_id,rubric_id,source_revision),
  FOREIGN KEY(room_id,rubric_id) REFERENCES public.classroom_assessment_drafts(room_id,id) ON DELETE CASCADE
);
CREATE TABLE public.classroom_assessment_task_rubrics (
  room_id uuid NOT NULL,
  task_id uuid NOT NULL,
  version_id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  PRIMARY KEY(room_id,task_id),
  FOREIGN KEY(room_id,task_id) REFERENCES public.classroom_tasks(room_id,id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,version_id) REFERENCES public.classroom_assessment_versions(room_id,id) ON DELETE CASCADE
);
CREATE TABLE public.classroom_assessment_grades (
  room_id uuid NOT NULL,
  product_id uuid NOT NULL,
  version_id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  scores jsonb NOT NULL CHECK (jsonb_typeof(scores)='array' AND jsonb_array_length(scores) BETWEEN 3 AND 5),
  total numeric(8,2) NOT NULL CHECK (total >= 0),
  max_points numeric(8,2) NOT NULL CHECK (max_points > 0 AND total <= max_points),
  comment text NOT NULL CHECK (char_length(comment) <= 2000),
  released boolean NOT NULL DEFAULT false,
  PRIMARY KEY(room_id,product_id),
  FOREIGN KEY(room_id,product_id) REFERENCES public.classroom_products(room_id,id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,version_id) REFERENCES public.classroom_assessment_versions(room_id,id) ON DELETE CASCADE
);
CREATE TABLE public.classroom_assessment_reviews (
  room_id uuid NOT NULL,
  id uuid NOT NULL,
  reviewer_id uuid NOT NULL,
  product_id uuid NOT NULL,
  version_id uuid NOT NULL,
  deadline timestamptz,
  revision integer NOT NULL CHECK (revision > 0),
  state text NOT NULL CHECK(state IN ('assigned','pending','approved','changes','rejected','revoked')),
  scores jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(scores)='array' AND jsonb_array_length(scores) <= 5),
  feedback text NOT NULL DEFAULT '' CHECK (char_length(feedback) <= 1500),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 800),
  PRIMARY KEY(room_id,id),
  FOREIGN KEY(room_id,reviewer_id) REFERENCES public.classroom_participants(room_id,id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,product_id) REFERENCES public.classroom_products(room_id,id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,version_id) REFERENCES public.classroom_assessment_versions(room_id,id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX classroom_assessment_review_assignment ON public.classroom_assessment_reviews(room_id,reviewer_id,product_id) WHERE state NOT IN ('revoked','rejected');
CREATE INDEX classroom_assessment_review_product ON public.classroom_assessment_reviews(room_id,product_id);
CREATE INDEX classroom_assessment_review_reviewer ON public.classroom_assessment_reviews(room_id,reviewer_id);
CREATE TABLE public.classroom_assessment_audit (
  room_id uuid NOT NULL,
  id uuid NOT NULL,
  product_id uuid NOT NULL,
  version_id uuid NOT NULL,
  teacher_id uuid NOT NULL REFERENCES public.classroom_users(id) ON DELETE CASCADE,
  revision integer NOT NULL CHECK (revision > 0),
  review_id uuid,
  previous jsonb,
  next jsonb NOT NULL,
  reason text NOT NULL CHECK (char_length(reason) <= 1000),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(room_id,id),
  FOREIGN KEY(room_id,product_id) REFERENCES public.classroom_products(room_id,id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,version_id) REFERENCES public.classroom_assessment_versions(room_id,id) ON DELETE CASCADE,
  FOREIGN KEY(room_id,review_id) REFERENCES public.classroom_assessment_reviews(room_id,id) ON DELETE CASCADE
);
CREATE INDEX classroom_assessment_audit_product ON public.classroom_assessment_audit(room_id,product_id);
CREATE INDEX classroom_assessment_audit_teacher ON public.classroom_assessment_audit(teacher_id);
CREATE INDEX classroom_assessment_audit_review ON public.classroom_assessment_audit(room_id,review_id);

-- Participant sessions never select assessment tables directly. After verification
-- and scope checks, the server returns explicit assignment/release projections.
DO $$ DECLARE relation text; BEGIN
 FOREACH relation IN ARRAY ARRAY['drafts','versions','task_rubrics','grades','reviews','audit'] LOOP
  EXECUTE format('ALTER TABLE public.classroom_assessment_%I ENABLE ROW LEVEL SECURITY',relation);
  EXECUTE format('ALTER TABLE public.classroom_assessment_%I FORCE ROW LEVEL SECURITY',relation);
  EXECUTE format('CREATE POLICY classroom_assessment_teacher ON public.classroom_assessment_%I FOR ALL TO lessonboard_app USING(public.classroom_teacher_owns(room_id)) WITH CHECK(public.classroom_teacher_owns(room_id))',relation);
  EXECUTE format('CREATE POLICY classroom_assessment_owner ON public.classroom_assessment_%I FOR ALL TO %I USING(true) WITH CHECK(true)',relation,current_user);
 END LOOP;
END $$;
GRANT SELECT,INSERT,UPDATE ON public.classroom_assessment_drafts,public.classroom_assessment_task_rubrics,public.classroom_assessment_grades,public.classroom_assessment_reviews TO lessonboard_app;
GRANT SELECT,INSERT ON public.classroom_assessment_versions,public.classroom_assessment_audit TO lessonboard_app;

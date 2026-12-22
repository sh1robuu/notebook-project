-- Observations remain teacher-private until an explicit results reveal.
ALTER TABLE public.classroom_prediction_manual ADD COLUMN observation text NOT NULL DEFAULT '' CHECK(char_length(observation)<=2000);
ALTER TABLE public.classroom_prediction_results ADD COLUMN observation text NOT NULL DEFAULT '' CHECK(char_length(observation)<=2000);
INSERT INTO public.classroom_prediction_manual(room_id,prediction_id,round,counts,observation)
 SELECT room_id,id,round,'[]'::jsonb,observation FROM public.classroom_predictions WHERE observation<>''
 ON CONFLICT(room_id,prediction_id,round) DO UPDATE SET observation=excluded.observation;
UPDATE public.classroom_prediction_results r SET observation=p.observation FROM public.classroom_predictions p
 WHERE r.room_id=p.room_id AND r.prediction_id=p.id AND r.round=p.round;
ALTER TABLE public.classroom_predictions DROP COLUMN observation;

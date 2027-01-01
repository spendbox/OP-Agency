-- Onepad speaks as an agency: "we", not "I", in the call scripts, answers and saved emails.
-- It only swaps those words, so scripts edited on the Playbook page keep every other edit. "My name is" stays.
-- Titles that quote the owner ("I’m not interested") and staff notes are left alone.
create function pg_temp.say_we(t text) returns text language plpgsql as $$
declare r text[]; begin
  -- Whole phrases that need more than one word changed.
  foreach r slice 1 in array array[
    ['I’d rather we don’t start', 'it’s better not to start'],
    ['I run an agency', 'We’re a marketing agency'],
    ['I run {{agency}}. We help', 'We’re {{agency}}, and we help'],
    ['I’m available', 'We’re available'],
    ['My last message', 'Our last message'],
    ['This is my last message', 'This is our last message']
  ] loop t := replace(t, r[1], r[2]); end loop;
  t := replace(t, 'I''', 'I’');
  t := regexp_replace(t, '\mI’m\M', 'I’re', 'g');
  t := regexp_replace(t, '\mI am\M', 'I are', 'g');
  t := regexp_replace(t, '\mI was\M', 'I were', 'g');
  -- "I" starts a sentence: first word, or after a full stop, question mark, colon, opening quote or new line.
  t := regexp_replace(t, '(^|[.?!:“"\n]\s*)I\M', '\1We', 'g');
  t := regexp_replace(t, '\mI\M', 'we', 'g');
  t := regexp_replace(t, '\mme\M', 'us', 'g');
  t := regexp_replace(t, '\mmyself\M', 'ourselves', 'g');
  t := regexp_replace(t, '\mmine\M', 'ours', 'g');
  t := regexp_replace(t, '\mmy\M(?! name)', 'our', 'g');
  return regexp_replace(t, '\mMy\M(?! name)', 'Our', 'g');
end $$;

update public.playbook set body = pg_temp.say_we(body)
where kind in ('say', 'ask', 'answer') and body <> pg_temp.say_we(body);

-- Emails that were saved in Settings. Unsaved ones already come from the website code.
update public.settings set data = jsonb_set(data, '{templates}', (
  select coalesce(jsonb_agg(t || jsonb_build_object('subject', pg_temp.say_we(t ->> 'subject'), 'body', pg_temp.say_we(t ->> 'body')) order by n), '[]'::jsonb)
  from jsonb_array_elements(data -> 'templates') with ordinality as x(t, n)))
where id = 1 and jsonb_typeof(data -> 'templates') = 'array';

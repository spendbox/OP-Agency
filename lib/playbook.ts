// Emails, the offer and the delivery steps from the Onepad playbook.
// Call scripts, questions and answers live in the database and are edited on the Playbook page.
import type { Template } from "./types";

const sign = "{{your_name}}\n{{agency}}, {{address}}\n\n{{opt_out}}";
export const TEMPLATES: Template[] = [
  { key: "email1", name: "Email 1", day: 0, subject: "{{business}} on Google Maps", body:
`Hello {{first_name}},

We searched for {{service}} near {{area}} on {{map_date}}, and {{competitor1}} came up before {{business}}.
We also noticed that {{gap}}.

We’ve put what we found in the attached PDF. It’s short, it’s about {{business}} only, and it shows what we’d fix first.

We’re {{agency}}, and we help {{niche}} get found on Google Maps and on AI tools like ChatGPT, in their own town and the towns around it.
Could we go through it on a 15 minute call? Would Tuesday or Wednesday work for you?

Thank you in anticipation of your response.

${sign}` },
  { key: "email2", name: "Email 2", day: 3, subject: "What ChatGPT says about {{service}} in {{city}}", body:
`Hello {{first_name}},

We asked ChatGPT for the best {{service}} in {{city}} on {{ai_date}}.
It named {{ai_competitor1}} and {{ai_competitor2}}. {{business}} was not on the list.
Would you like us to send you the answer it gave?

${sign}` },
  { key: "email3", name: "Email 3", day: 7, subject: "Google reviews for {{business}}", body:
`Hello {{first_name}},

When we checked on {{reviews_date}}, {{competitor1}} had {{competitor_reviews90}} Google reviews from the last 90 days. {{business}} had {{reviews90}}.
We’re available for 15 minutes this week if you’d like to go over how to close that gap.

${sign}` },
  { key: "email4", name: "Email 4", day: 14, subject: "Our last message, {{first_name}}", body:
`Hello {{first_name}},

This is our last message on this.
If getting found on Google becomes a priority later, kindly reply and we will prepare a fresh check for you.
Have a great day ahead.

${sign}` },
];

/** The only place the split first month is written. It shows on a lead only after staff switch it on there. */
export const SPLIT = "We can split the first month. {{deposit}} starts the work. The remaining {{balance}} is due when everything on this checklist is delivered, and we go through it together on video by day 30. From month two it is {{price}} in advance. Would that make it easier to start?";

export const DELIVERABLES = [
  "Google profile rebuilt: categories, services, description, hours and 15 to 20 real photos",
  "Review request message and link set up, and all existing reviews answered",
  "Five website pages written: three for main services, two for main areas",
  "Name, address and phone number corrected on the main directories",
  "Five other websites asked to add the business, such as the chamber of commerce and trade directories",
  "AI search check on 10 customer questions, with clear answers added to the website",
  "Local Services Ads: eligibility checked, and set up if the category qualifies",
  "Day-30 report with before and after maps, explained on a video call",
];
export const TERMS = [
  "The first month is complete when the eight checklist items have been delivered. Completion does not depend on any ranking, traffic or sales result.",
  "The client has three working days to approve or correct each page. After that, the page counts as delivered.",
];

export type PlanTask = { key: string; day: number; title: string; how: string; done_when: string; needs_approval?: boolean };
export const PHASES: [number, string][] = [[2, "Start"], [7, "Google profile and reviews"], [21, "Website pages"], [25, "Listings and links"], [28, "AI answers and ads"], [30, "Report"]];
export const MONTH_ONE: PlanTask[] = [
  { key: "notice", day: 1, title: "Send Google’s “Working with a third party” notice", how: "Copy the email from Helpers below and send it.\nAttach or link Google’s notice. Agencies must share it with every client.", done_when: "Client has it by email" },
  { key: "access", day: 1, title: "Get Manager access to the Google profile", how: "Ask the owner to open their Business Profile, then Settings, then People and access, then Add.\nThey enter the work email and choose Manager.\nThe client stays the owner. Never ask for a password.", done_when: "You can open the profile from your own account" },
  { key: "before", day: 2, title: "Save the “before” map and AI answers", how: "Open the audit in the audit tool.\nTake a screenshot of the map and each AI answer with the date showing.\nThese become the “before” pictures to compare with on day 30.", done_when: "Files saved with the date showing" },
  { key: "categories", day: 7, title: "Set the main and extra Google categories", how: "Open the top competitor on Google Maps and note the category under their name. GMB Everywhere shows the extra ones.\nIn the client’s profile choose Edit profile, then Business category.\nPick the main category that matches the service they most want. Add only extra ones they really offer.", done_when: "Every category matches a service they really offer" },
  { key: "profile", day: 7, title: "Fill in services, description and hours", how: "Edit profile, then Services: add every real service with one plain sentence each.\nDescription: what they build, where, and for whom. No links, prices or keyword lists.\nSet normal hours and holiday hours.\nSet the service area to the places they really travel to.", done_when: "Profile has no empty sections" },
  { key: "photos", day: 7, title: "Add 15 to 20 real photos", how: "Ask the client for finished jobs, work in progress, the team and the trucks.\nUse only their own photos. No stock photos.\nAdd a logo and a cover photo too.", done_when: "15 or more real photos are live" },
  { key: "reviews", day: 7, title: "Set up review requests", how: "In the profile choose Ask for reviews and copy the link. Paste it in Helpers below.\nCopy the ready message and send it to every past customer, not only the happy ones.\nNever pay for a review or tell people what to write.", done_when: "First requests have gone out" },
  { key: "replies", day: 7, title: "Answer every existing review", how: "Thank each person by name and mention nothing private.\nFor a bad review: say sorry it happened, and give a phone number to put it right.", done_when: "Every review has a reply" },
  { key: "page1", day: 21, title: "Service page 1", how: "Write about one service only. Put the service and main area in the page title and main heading.\nCover what it is, sizes or options, how long it takes, price range if the client agrees, and photos of real jobs.\nEnd with the phone number.\nSend it for approval.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "page2", day: 21, title: "Service page 2", how: "Same steps as page 1, for the second service.\nWrite it fresh. Don’t copy page 1 and swap the words.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "page3", day: 21, title: "Service page 3", how: "Same steps as page 1, for the third service.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "area1", day: 21, title: "Area page 1", how: "Choose a town where the map is weak and the client wants work.\nMention real jobs there, travel time, and anything local such as permits or soil.\nIf there is nothing true to say about the area, choose another one.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "area2", day: 21, title: "Area page 2", how: "Same steps as area page 1, for the second area.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "schema", day: 21, title: "Add the business details code to the website", how: "Copy the business details code from Helpers below and fill in the empty parts.\nAsk whoever runs the website to paste it in the home page.\nTest the page at search.google.com/test/rich-results.", done_when: "The page passes Google’s test" },
  { key: "listings", day: 25, title: "Correct the main listings", how: "Check Apple Maps, Bing, Yelp, Facebook and the main trade directories.\nThe name, address and phone must match the Google profile exactly.\nRemove or merge duplicates.", done_when: "All show the same details" },
  { key: "links", day: 25, title: "Ask five websites for a listing or link", how: "Start with websites the AI tools quoted in the audit.\nThen try suppliers, the local chamber of commerce and trade associations.\nWrite down who was asked and when.", done_when: "Five requests sent" },
  { key: "answers", day: 28, title: "Add clear answers to the 10 customer questions", how: "Use the 10 questions from the audit.\nAnswer each one in two or three plain sentences on the most relevant page, with price ranges where the client agrees.\nNormal text is enough. No special FAQ code.", done_when: "Answers are live or sent for approval", needs_approval: true },
  { key: "lsa", day: 28, title: "Check Local Services Ads", how: "Look for the trade on Google’s Local Services category list for the US.\nIf it isn’t there, write that in the note and finish this step.\nIf it is, ask if they want it. The ad money is extra and goes from them to Google, so get their yes in writing first.\nThen help them apply.", done_when: "Live, or the reason written down" },
  { key: "report", day: 30, title: "Repeat the map and AI check, and send the report", how: "Repeat the scan in the audit tool, on the same map points, and ask the same 10 questions.\nCreate a report below and fill in the numbers.\nExplain it on a video call.", done_when: "Report sent and explained" },
];
export const MONTHLY: PlanTask[] = [
  { key: "photos", day: 7, title: "New photos and one profile update every week", how: "Ask the client for photos of this week’s job.\nPost one short update with a real photo each week.", done_when: "Four updates posted" },
  { key: "replies", day: 28, title: "Reply to every new review", how: "Check twice a week.", done_when: "No review without a reply" },
  { key: "page1", day: 14, title: "New or improved page 1", how: "Choose the service or area where the map is weakest.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "page2", day: 14, title: "New or improved page 2", how: "Choose the next weakest service or area.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "page3", day: 21, title: "New or improved page 3", how: "Improve an existing page with new photos, prices or answers.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "page4", day: 21, title: "New or improved page 4", how: "Improve an existing page with new photos, prices or answers.", done_when: "Approved, or three working days have passed", needs_approval: true },
  { key: "links", day: 25, title: "Three to five new listing or link requests", how: "Start with websites the AI tools quoted this month.", done_when: "Three or more requests sent" },
  { key: "scan", day: 28, title: "Same map points and same 10 AI questions", how: "Repeat the scan in the audit tool.\nCreate a report below and fill in the numbers.", done_when: "Report is complete" },
  { key: "report", day: 30, title: "20-minute video review", how: "Show the five numbers and agree what comes next.\nAt day 90, compare the first map with the latest one. Ask for a testimonial and one introduction.", done_when: "Client has seen the report" },
];

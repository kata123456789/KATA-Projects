/**
 * The Resource Hub: short, practical guides for students doing a science project, grouped by
 * topic. The page layout follows brilliant.org/resources. Bodies use the safe Markdown subset in
 * `lib/editorial/markdown.ts` and are rendered as React elements, never as HTML.
 *
 * Keep the guides general and accurate. Do not state competition rules, syllabus requirements or
 * statistics the archive cannot back up, and keep the "Publishing on the archive" guides in step
 * with the editor, media and review rules (see `lib/help/articles.ts`).
 */

export type ResourceGuide = { slug: string; title: string; summary: string; body: string };
export type ResourceTopic = { slug: string; title: string; summary: string; guides: ResourceGuide[] };

export const RESOURCE_TOPICS: ResourceTopic[] = [
  {
    slug: "starting-a-project",
    title: "Starting a Project",
    summary: "Find a question worth investigating and turn it into a clear plan.",
    guides: [
      {
        slug: "choosing-a-research-question",
        title: "How to choose a research question you can actually answer",
        summary: "A good question is specific, testable and possible with the time, materials and help you have.",
        body: `A good research question is specific enough to test, small enough to finish, and interesting enough that you will want to keep going when it gets hard. Start from something you have noticed, narrow it until you can measure an answer, and check that you can do it with the time, equipment and help you really have.

## Start from what you notice

The best projects often begin close to home. Look at problems and patterns around you:

- Something that wastes water, energy, money or time at home or at school.
- A crop, animal or plant that does better in one place than another.
- A local material that could replace something expensive or imported.
- A daily task that could be measured, sped up or made safer.

Write down five or six of these before you choose one. Your first idea is rarely your best.

## Narrow it down

"How can we reduce pollution?" is a topic, not a question. Narrow it until it names what you will change and what you will measure:

- **Too broad:** Does fertiliser help plants grow?
- **Better:** How does the amount of compost added to soil affect the height of bean seedlings after three weeks?

The narrower question tells you exactly what to set up, what to measure and when to stop.

## Check that it is testable

Ask yourself:

1. Can I measure the result with a number or a clear observation?
2. Can I change one thing and keep the rest the same?
3. Can I repeat the test enough times to trust the result?

If any answer is no, adjust the question before you start.

## Check that it is doable

Be honest about your limits. List the equipment you need and where it will come from, how long each test takes, and whether you need an adult or teacher to supervise. A smaller project done carefully is far stronger than an ambitious one left half finished.

## Look at what others have done

Browse [projects in the archive](/discover) and read around your topic. You are not looking for a project to copy, but for gaps: a different material, a local condition nobody has tested, or a better way to measure. Note where your ideas came from so you can credit them later.`,
      },
      {
        slug: "writing-a-problem-statement",
        title: "How to write a problem statement",
        summary: "Three or four sentences that explain what the problem is, who it affects and why it is worth solving.",
        body: `A problem statement explains, in a few sentences, what is wrong, who it affects, and why it matters enough to investigate. It comes before your objectives and method, and it should make a reader understand why your project exists.

## What to include

A strong problem statement usually answers four questions:

1. **What is the problem?** Describe it plainly and specifically.
2. **Who or what does it affect?** A household, a farm, a school, an ecosystem.
3. **Why does it matter?** What is lost: money, time, health, harvest, safety.
4. **What gap will your project address?** What is not yet known or not yet solved.

## An example

> Many households that cook with firewood produce smoke inside the kitchen, which can irritate the eyes and lungs. Improved cookstoves exist, but they can be too expensive for some families. This project investigates whether a stove built from locally available clay and scrap metal can reduce the amount of firewood used to boil water.

Notice that it does not jump to the answer. It sets up the question the project will test.

## Common mistakes

- **Being too vague.** "Pollution is a big problem" tells the reader nothing about your project.
- **Stating the solution as the problem.** "There is no clay stove" is not a problem; smoke and wasted firewood are.
- **Claiming facts you cannot support.** If you mention how common a problem is, say where the information came from. If you do not have a source, describe what you have observed instead.
- **Writing too much.** Keep it to one short paragraph. The detail belongs in your method and results.

## Check it

Read it aloud to someone who knows nothing about your project. If they can tell you what the problem is and why you care about it, your statement works.`,
      },
      {
        slug: "objectives-and-hypotheses",
        title: "Turning your question into objectives and a hypothesis",
        summary: "Objectives say what you will do; a hypothesis predicts what you expect to find and why.",
        body: `Objectives list what your project will do. A hypothesis predicts what you expect to happen and gives a reason. Together they turn a question into a plan that you, and anyone reading your project, can check against your results.

## Writing objectives

Objectives are short statements that start with an action verb. Each one should be something you can clearly say you did or did not achieve.

- To build a solar water heater from recycled materials.
- To measure the water temperature every 15 minutes for three hours.
- To compare the heater's performance on sunny and cloudy days.

Aim for two to four objectives. If you have more, your project may be too big.

## Writing a hypothesis

A hypothesis is a prediction you can test. A useful pattern is:

> **If** I change *this*, **then** *this* will happen, **because** *this reason*.

For example:

> If the inside of the heater is painted black, then the water will reach a higher temperature than in an unpainted heater, because dark surfaces absorb more sunlight.

The "because" matters. It shows you have thought about the science, not just guessed.

## Not every project needs a hypothesis

If you are building something, such as a device or a piece of software, you may have design goals instead: what it must do, how well, and how you will test it. If you are describing something, such as a survey of plants in an area, you may have research questions instead. Use whatever fits your project, and say so clearly.

## It is fine to be wrong

A hypothesis that turns out to be wrong is not a failed project. Explaining why your prediction did not hold is often the most interesting part of a write-up. What matters is that you tested it fairly and reported what really happened.`,
      },
    ],
  },
  {
    slug: "designing-your-investigation",
    title: "Designing Your Investigation",
    summary: "Plan fair tests, write a method others can follow and work safely.",
    guides: [
      {
        slug: "variables-and-fair-tests",
        title: "Variables and fair tests: changing one thing at a time",
        summary: "Change one thing, measure one thing and keep everything else the same.",
        body: `A fair test changes only one thing at a time, measures the effect, and keeps everything else the same. That is the only way to be confident that the thing you changed caused the result you saw.

## The three kinds of variable

- **Independent variable:** the one thing you deliberately change. For example, the amount of compost in the soil.
- **Dependent variable:** what you measure to see the effect. For example, the height of the seedlings.
- **Controlled variables:** everything you keep the same so it cannot affect the result. For example, the type of seed, the pot size, the amount of water and where the pots stand.

Write all three down before you start. Most weak projects fail because a controlled variable was forgotten.

## Use a control

A control is a version of your test where the independent variable is left at zero or at its normal level. If you are testing compost, one set of pots gets no compost. Without a control, you cannot say whether the compost made any difference at all.

## Repeat your tests

One result can be luck. Test each condition several times, or use several plants, samples or trials for each condition. Three is a common minimum; more is better if you can manage it. Repeats let you see how much your results vary and calculate an average.

## Measure carefully

- Decide on your units before you start and use them throughout.
- Use the same instrument for every measurement.
- Measure at the same time of day if the time could matter.
- Record every reading, including the odd ones. Do not quietly leave out results that look wrong; note them and explain them later.

## A quick check

Before you start, ask: "If my result changes, could anything other than my independent variable have caused it?" If the answer is yes, control that thing too.`,
      },
      {
        slug: "writing-a-methodology",
        title: "How to write a methodology someone else could follow",
        summary: "List your materials and write numbered steps clear enough for another student to repeat your work.",
        body: `Your methodology explains exactly what you did, in enough detail that another student could repeat your investigation and check your results. Write it as a list of materials followed by numbered steps.

## Materials and equipment

List everything you used, with quantities and sizes where they matter:

- 12 plastic pots, 15 cm across
- 36 bean seeds of the same variety
- 3 kg of garden soil, mixed well
- Compost
- A ruler marked in millimetres
- A measuring jug

If you made or adapted equipment, describe it, and add a photo or a labelled diagram in your project.

## Steps

Number each step and keep it to one action. Include amounts, times and conditions:

1. Fill each pot with 250 g of soil.
2. Mix 0 g, 25 g, 50 g or 75 g of compost into the soil, using three pots for each amount.
3. Plant three seeds 2 cm deep in each pot.
4. Water each pot with 100 ml of water every morning.
5. After 21 days, measure the height of each seedling from the soil to the tip of the highest leaf.

## Tips

- **Write it as you go.** Keep a notebook during the experiment and record what you actually did, not what you planned.
- **Include the changes.** If you had to change a step partway through, say what changed and why. Honest methods are more useful than tidy ones.
- **Say how you recorded results.** Tables, photographs, a data logger, a phone app.
- **Mention safety.** Note any precautions, such as gloves, eye protection or adult supervision.

## Check it

Give your method to a friend and ask whether they could do the experiment from it alone. Every question they ask shows you a gap to fill.`,
      },
      {
        slug: "working-safely-and-ethically",
        title: "Working safely and ethically",
        summary: "Plan for hazards, get permission when people or animals are involved, and get help from an adult.",
        body: `Safe and ethical work protects you, the people around you and anything living in your investigation. Before you start, think through what could go wrong, ask a teacher or another responsible adult to check your plan, and get permission whenever people or animals are involved.

## Spot the hazards

Go through your method step by step and ask what could cause harm:

- **Chemicals:** acids, bleach, fuels and some fertilisers can burn or poison.
- **Heat and fire:** stoves, candles, soldering irons and hot water.
- **Electricity:** mains power is dangerous. Use batteries or low-voltage supplies wherever you can.
- **Sharp tools:** knives, saws, broken glass and wire.
- **Living things:** mould, bacteria and some plants and animals can make people ill.

For each hazard, write down how you will reduce the risk: protective equipment, a safer alternative, working outside or having an adult present.

## Get supervision

Ask a teacher or another responsible adult to look at your plan before you begin, especially if your project involves chemicals, heat, electricity, tools or microorganisms. If they say a step is too risky, change the step.

## Working with people

If your project involves surveys, interviews, tests on people or photographs of people:

- Explain what the project is about and what you will ask them to do.
- Ask for their permission, and make it clear they can say no or stop at any time.
- Do not collect more personal information than you need.
- Keep answers anonymous in your write-up. Report totals and averages, not named individuals.

## Working with animals

Avoid causing any harm, stress or pain. Observing animals in their normal surroundings is usually better than experimenting on them. If your project involves animals, ask a teacher to check that it is appropriate before you start.

## Respect the environment

Collect only what you need from nature, return what you can, and dispose of chemicals and waste safely.`,
      },
    ],
  },
  {
    slug: "results-and-writing-up",
    title: "Results & Writing Up",
    summary: "Present your data clearly, draw honest conclusions and credit your sources.",
    guides: [
      {
        slug: "presenting-results",
        title: "How to present your results with tables and graphs",
        summary: "Record raw data in a table, then choose the graph that makes the pattern easy to see.",
        body: `Record every measurement in a clear table first, then choose a graph that makes the pattern easy to see. Describe what the graph shows in words, so a reader does not have to work it out alone.

## Start with a table

Put your independent variable in the first column and your measurements in the columns after it. Include a column for each repeat and one for the average.

- Give every column a heading with its unit, for example "Height (cm)".
- Use the same number of decimal places throughout a column.
- Keep your raw data, even if you only show averages in your write-up.

In the archive editor, you can describe your results in words and add photos of your tables, graphs and apparatus in the Media step.

## Choose the right graph

- **Bar chart:** when your independent variable is a set of categories, such as different materials or brands.
- **Line graph or scatter graph:** when your independent variable is a number that changes steadily, such as time, temperature or amount.
- **Pie chart:** only for parts of a whole, such as survey answers that add up to 100%.

## Make every graph readable

1. Give it a title that says what it shows.
2. Label both axes, including units.
3. Start the axes at sensible values and use even steps.
4. Put the independent variable on the horizontal axis and the dependent variable on the vertical axis.
5. If you compare several conditions, use a key.

## Describe the pattern

After each graph, write a sentence or two about what it shows:

> Seedling height increased as more compost was added, from an average of 8.2 cm with no compost to 12.6 cm with 50 g. Pots with 75 g of compost were slightly shorter than those with 50 g.

Describe the results here; save the explanation for your conclusion.

## Report the odd results

If one reading does not fit the pattern, do not delete it. Show it, mark it, and suggest a reason in your discussion.`,
      },
      {
        slug: "writing-a-conclusion",
        title: "How to write a conclusion that answers your question",
        summary: "Answer your question, say whether your hypothesis held, explain why, and be honest about the limits.",
        body: `A conclusion answers your research question directly, says whether your results supported your hypothesis, explains why, and is honest about how sure you can be. It should not introduce new results.

## A simple structure

1. **Answer the question.** Start with one clear sentence.
2. **Refer to the evidence.** Point to the results that support your answer, with numbers.
3. **Compare with your hypothesis.** Did it hold, partly hold or not hold?
4. **Explain.** Use science to suggest why the results came out this way.
5. **Discuss limitations.** What might have affected your results?
6. **Suggest next steps.** What would you test next, or do differently?

## An example

> Adding compost increased the growth of bean seedlings up to 50 g per pot, where the average height was 12.6 cm compared with 8.2 cm with no compost. This partly supports the hypothesis that more compost would always produce taller plants, because growth fell slightly at 75 g. A possible reason is that the soil held too much water at the highest amount. The test used only three pots per amount and ran for three weeks, so a longer trial with more plants would give a more reliable answer.

## Be honest about uncertainty

Avoid words like "proved". A school project can show that results **support** or **suggest** something. Mention anything that might have affected your results, such as a small number of repeats, equipment that was not very precise, or conditions you could not control.

## Keep claims in proportion

Only claim what your results show. If you tested one type of soil, do not say your finding applies to all soils. If you think it might, say so as a suggestion for further work.

## Say why it matters

End with a sentence linking back to your problem statement. Who could use what you found, and how?`,
      },
      {
        slug: "crediting-sources",
        title: "How to credit sources and avoid plagiarism",
        summary: "Write in your own words, say where ideas and facts came from, and only use images you are allowed to share.",
        body: `Write your project in your own words, and say where every fact, idea, image or method you borrowed came from. Crediting sources shows the reader where to check your information and makes clear which work is yours.

## What needs a credit

- Facts and figures you did not measure yourself.
- Ideas, explanations or methods that came from a book, website, article or person.
- Images, diagrams and graphs you did not make.
- Direct quotes, which also need quotation marks.

Common knowledge, such as "water boils at 100 °C at sea level", does not need a credit.

## Keep a list as you go

Each time you use a source, write down:

- The author or organisation.
- The title of the book, article or page.
- The year it was published, if shown.
- Where to find it: the publisher, or the web address and the date you looked at it.

## A simple format

Your teacher may ask for a particular style. If not, keep it consistent. For example:

> Author or organisation (year). *Title.* Publisher or website. Web address, accessed date.

In the text, mention the source briefly where you use it, such as "(Author, year)", and list the full details at the end.

## Use your own words

Read the source, close it, and explain the idea as you understand it. If you cannot explain it without copying, you do not understand it well enough yet. Read further, or ask your teacher.

## Using AI tools

If you used an AI tool to help you find ideas, check spelling or understand a topic, say how you used it. Check anything it tells you against a reliable source, because it can be wrong. The research, measurements and conclusions must be your own.

## Images

Use photos and diagrams you made yourself wherever you can. Only upload images you have permission to share, and credit their source.`,
      },
    ],
  },
  {
    slug: "publishing-on-the-archive",
    title: "Publishing on the Archive",
    summary: "Get your project ready, take good photos and keep personal information private.",
    guides: [
      {
        slug: "preparing-your-project",
        title: "What to prepare before you publish your project",
        summary: "Have your write-up, photos and optional PDF report ready before you open the editor.",
        body: `Before you open the editor, have your written sections, your photos and, if you have one, your PDF report ready. Your project stays a private draft until you submit it, so you can save your work and come back to it.

## The four steps

The project editor has four steps:

1. **Overview:** title, category, completion year and a short summary.
2. **Research:** problem statement, objectives, methodology, results and conclusion.
3. **Media:** a cover image and other photos, and an optional PDF report.
4. **Review:** check everything and preview your project before you submit it.

## Write first, then paste

It is easier to write and edit your sections in a document or notebook first. Use the guides in this Resource Hub to help with each one:

- [Writing a problem statement](/resources/starting-a-project/writing-a-problem-statement)
- [Objectives and hypotheses](/resources/starting-a-project/objectives-and-hypotheses)
- [Writing a methodology](/resources/designing-your-investigation/writing-a-methodology)
- [Presenting results](/resources/results-and-writing-up/presenting-results)
- [Writing a conclusion](/resources/results-and-writing-up/writing-a-conclusion)

## Write a summary readers will click

Your summary appears on your project's card in the archive. In two or three sentences, say what you investigated, how and what you found. Avoid starting with "In this project I…".

## Get your files ready

- Up to six JPEG, PNG or WebP images, each 5 MB or smaller, including your cover image.
- An optional PDF report of up to 50 pages and 15 MB, when the Media step shows that PDF reports are being accepted.

## Check before you submit

Read the [submission guidelines](/guidelines), use the preview to see your project as readers will, and remove any personal information. Submitting sends your project to an administrator for review. It appears in the archive only once it is approved.`,
      },
      {
        slug: "photographing-your-project",
        title: "How to take clear photos of your project",
        summary: "Good light, a plain background and a steady hand make your apparatus and results easy to understand.",
        body: `Clear photos help readers understand your project at a glance. Use natural light, a plain background and a steady camera, and take photos throughout your investigation, not only at the end.

## What to photograph

- **Your apparatus:** the full set-up, then close-ups of important parts.
- **Your process:** key steps while you do them.
- **Your results:** samples side by side, readings on an instrument, before-and-after comparisons.
- **Your tables and graphs:** if they are on paper, photograph them flat and straight-on.

## Light

Daylight is best. Work near a window or outside in the shade, where the light is bright but soft. Avoid direct midday sun, which causes harsh shadows, and avoid the camera flash, which causes glare.

## Background

Put small objects on a plain sheet of paper or cloth. Clear away clutter so nothing distracts from your work.

## Framing

- Fill the frame with your subject, but leave a small border around it.
- Hold the phone steady with both hands, or rest it on something.
- Tap the screen to focus on the most important part.
- Take a few shots of each and keep the sharpest one.
- Put a ruler or coin next to small objects to show their size.

## Choose a strong cover image

Your cover image appears on your project's card. Pick a clear, bright photo that shows what your project is about, such as your finished device or your most striking result.

## Before you upload

Check every photo for faces, names, school badges, documents and screens that show personal information, and crop or retake them. Remember that each image must be a JPEG, PNG or WebP file of 5 MB or smaller, and you can add up to six.`,
      },
      {
        slug: "protecting-personal-information",
        title: "Keeping personal information out of your project",
        summary: "Check your text, photos and PDF for details that could identify you or anyone else.",
        body: `A published project can be read by anyone, so remove details that could identify you or other people before you submit it. Check your writing, every photo and your PDF report, including parts that are easy to miss.

## What to remove

- Phone numbers, email addresses and home addresses.
- Identification documents and numbers.
- Signatures.
- Names, faces and other identifying details of people who helped or took part, unless they have agreed.
- Exact locations of homes.

## Check your photos

Look carefully at the whole image, not just the subject:

- Faces in the background.
- Names on books, certificates, uniforms or badges.
- Documents, letters or screens that are visible in the shot.

Cropping a preview may not remove the hidden part of a file, so crop or retake the original photo and upload the new version.

## Check your PDF report

PDF reports often include a cover page with personal details. Remove the cover page or the details before you upload, and check headers, footers and any scanned pages.

## Survey and interview data

Report totals, percentages and averages rather than individual answers. Never publish a list of names alongside responses.

## Only share what you are allowed to

Upload only photos and files you made, or have permission to share. If someone else took a photo, ask them first.

## Changed your mind?

You can withdraw a project you published. It leaves the public archive and becomes a private draft again. If you spot a problem with someone else's project, use **Report** on its page. See the [Help Center](/help) for more.`,
      },
    ],
  },
];

export function findResourceTopic(slug: string) {
  return RESOURCE_TOPICS.find(topic => topic.slug === slug) ?? null;
}

export function findResourceGuide(topicSlug: string, guideSlug: string) {
  const topic = findResourceTopic(topicSlug);
  const guide = topic?.guides.find(item => item.slug === guideSlug);
  return topic && guide ? { topic, guide } : null;
}

export function resourcePath(topicSlug: string, guideSlug?: string) {
  return guideSlug ? `/resources/${topicSlug}/${guideSlug}` : `/resources/${topicSlug}`;
}

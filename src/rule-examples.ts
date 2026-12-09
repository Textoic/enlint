import { ErrorId } from "./types/index.js";

export type RuleExample = { text: string; fixed: string };

export const ruleExamples: Record<ErrorId, RuleExample[]> = {
  [ErrorId.NO_ABSOLUTE_PHRASES]: [
    {
      text: "His hands shaking, he opened the envelope.",
      fixed: "His hands shook as he opened the envelope.",
    },
    {
      text: "Her voice trembling, she read the verdict aloud.",
      fixed: "Her voice trembled as she read the verdict aloud.",
    },
    {
      text: "Its engine roaring, the truck climbed the hill.",
      fixed: "The truck's engine roared as it climbed the hill.",
    },
  ],
  [ErrorId.NO_BAD_WORDS]: [
    {
      text: "We need to delve into the data.",
      fixed: "We need to explore the data.",
    },
    {
      text: "At this point in time we agree.",
      fixed: "Now we agree.",
    },
    {
      text: "It was an added bonus.",
      fixed: "It was a bonus.",
    },
  ],
  [ErrorId.NO_CONVOLUTED_SENTENCES]: [
    {
      text: "He stayed because the car that she drove broke down, and nobody knew when the bus left or whether it ran.",
      fixed: "Her car broke down, so he stayed. Nobody knew when the bus left or whether it ran.",
    },
    {
      text: "She called when the train stopped, but he was out because the dog that he walks had run off.",
      fixed: "She called when the train stopped. He was out because his dog had run off.",
    },
    {
      text: "We paid what they asked, and the car that we bought broke down before we got home, so I wrote to them.",
      fixed: "We paid what they asked. The car broke down before we got home, so I wrote to them.",
    },
  ],
  [ErrorId.NO_EXPLAINED_ANTONYMS]: [
    {
      text: "I do not agree.",
      fixed: "I disagree.",
    },
    {
      text: "The door was not visible.",
      fixed: "The door was invisible.",
    },
    {
      text: "The plan is not legal.",
      fixed: "The plan is illegal.",
    },
  ],
  [ErrorId.NO_EXPLAINED_INTENSIFIERS]: [
    {
      text: "The room was very dirty.",
      fixed: "The room was filthy.",
    },
    {
      text: "The results were really bad.",
      fixed: "The results were awful.",
    },
    {
      text: "It was very cold outside.",
      fixed: "It was freezing outside.",
    },
  ],
  [ErrorId.NO_HIGH_LEXICAL_DENSITY]: [
    {
      text: "The implementation of the new policy framework required extensive consultation with regional stakeholder groups and a comprehensive assessment methodology drawn from prior work.",
      fixed: "To put the new policy in place, we consulted regional groups at length and judged the results with methods from earlier work.",
    },
    {
      text: "The evaluation of the proposed modification to the regional distribution network necessitated careful consideration of infrastructure investment requirements and the prioritization of maintenance activities.",
      fixed: "Before we changed the regional network, we had to weigh what the new pipes and depots would cost and decide which repairs came first.",
    },
    {
      text: "Successful completion of the migration depended on the standardization of data collection procedures and the elimination of redundant verification steps across departments.",
      fixed: "The migration worked only once every department collected data the same way and stopped checking it twice.",
    },
  ],
  [ErrorId.NO_MIXED_DIALECTS]: [
    {
      text: "The colour of the car park.",
      fixed: "The color of the parking lot.",
    },
    {
      text: "We organised the program around the color theme.",
      fixed: "We organized the program around the color theme.",
    },
    {
      text: "Our favourite color is gray.",
      fixed: "Our favorite color is gray.",
    },
  ],
  [ErrorId.NO_NEGATED_CONTRASTS]: [
    {
      text: "The span is the phrase, not a stray overlap.",
      fixed: "The span is the phrase.",
    },
    {
      text: "It's a feature, not a bug.",
      fixed: "It's a feature.",
    },
    {
      text: "The problem is the process, not the people.",
      fixed: "The problem is the process.",
    },
  ],
  [ErrorId.NO_NESTED_CLAUSES]: [
    {
      text: "The report that the analyst who the board hired drafted was lost.",
      fixed: "The board hired an analyst to draft a report, and the report went missing.",
    },
    {
      text: "The house that the man who the bank sued built was sold.",
      fixed: "The bank sued the man who built the house, and the house was sold.",
    },
    {
      text: "The email that the intern who the manager trained sent was deleted.",
      fixed: "The manager trained an intern, and the intern's email got deleted.",
    },
  ],
  [ErrorId.NO_NOUN_CLUSTERS]: [
    {
      text: "Runway light connection resistance calibration.",
      fixed: "Calibrating the resistance of runway light connections.",
    },
    {
      text: "The customer account data migration schedule slipped.",
      fixed: "The schedule for moving customer account data slipped.",
    },
    {
      text: "Check the engine oil pressure warning light.",
      fixed: "Check the warning light for engine oil pressure.",
    },
  ],
  [ErrorId.NO_PASSIVE_SENTENCES]: [
    {
      text: "The piano is played by John.",
      fixed: "John plays the piano.",
    },
    {
      text: "The report was written by the committee.",
      fixed: "The committee wrote the report.",
    },
    {
      text: "The decision was made by the board.",
      fixed: "The board made the decision.",
    },
  ],
  [ErrorId.NO_SIMILES]: [
    {
      text: "He fought like a lion.",
      fixed: "He fought hard and never gave ground.",
    },
    {
      text: "He slept like a baby.",
      fixed: "He slept soundly through the night.",
    },
    {
      text: "The deadline loomed like a storm cloud.",
      fixed: "The deadline was two days away, and nobody was ready.",
    },
  ],
  [ErrorId.NO_SPECIAL_PUNCTUATION]: [
    {
      text: "The result was clear — we had won.",
      fixed: "The result was clear: we had won.",
    },
    {
      text: "We had one goal — ship by Friday.",
      fixed: "We had one goal: ship by Friday.",
    },
    {
      text: "Read pages 10–20 before class.",
      fixed: "Read pages 10-20 before class.",
    },
  ],
  [ErrorId.NO_UNMARKED_RELATIVES]: [
    {
      text: "The open-source pieces every product shares.",
      fixed: "Every product shares these open-source pieces.",
    },
    {
      text: "Or a first name he'd never hear anyone use.",
      fixed: "Or he would get a first name he'd never hear anyone use.",
    },
    {
      text: "The one thing the old system did well.",
      fixed: "The old system did one thing well.",
    },
  ],
  [ErrorId.NO_NOT_JUST_BUT]: [
    {
      text: "It is not just a tool, but a way of life.",
      fixed: "It is a tool and a way of life.",
    },
    {
      text: "This is not merely a bug, but a design flaw.",
      fixed: "This bug is a design flaw.",
    },
    {
      text: "She is not just a manager, but a mentor.",
      fixed: "She is a manager and a mentor.",
    },
  ],
  [ErrorId.NO_STACKED_HEDGES]: [
    {
      text: "Prices might possibly fall next year.",
      fixed: "Prices might fall next year.",
    },
    {
      text: "The rent may perhaps rise again.",
      fixed: "The rent may rise again.",
    },
    {
      text: "The data could potentially show a trend.",
      fixed: "The data could show a trend.",
    },
    {
      text: "The cuts suggest that the town could face a deficit.",
      fixed: "The cuts point to a deficit for the town.",
    },
  ],
  [ErrorId.NO_TEASERS]: [
    {
      text: "There's one more effect, and it's the one I like best.",
      fixed: "The queue also empties overnight.",
    },
    {
      text: "There's one more reason, and it's the one I care about most.",
      fixed: "I care most about the last reason: cost.",
    },
    {
      text: "There's a third option, and it's the one I'd pick.",
      fixed: "I'd pick the third option.",
    },
  ],
  [ErrorId.NO_WHICH_TAILS]: [
    {
      text: "Prices doubled, which is the bit a page buries in a chart.",
      fixed: "Prices doubled.",
    },
    {
      text: "The team shipped a week late, which is the part the press release skips.",
      fixed: "The team shipped a week late.",
    },
    {
      text: "Sales fell in March, which is the number the board keeps asking about.",
      fixed: "Sales fell in March. The board keeps asking about that number.",
    },
  ],
  [ErrorId.NO_PRECISE_FIGURES]: [
    {
      text: "That is 3.869 times 1.967, near 7.61.",
      fixed: "That is about 7.6.",
    },
    {
      text: "Growth was 4.7362 percent this quarter.",
      fixed: "Growth was about 4.7 percent this quarter.",
    },
    {
      text: "That comes to 0.4172 of the total, near 41.72 percent.",
      fixed: "That comes to about 42 percent of the total.",
    },
  ],
  [ErrorId.NO_CAN_CANNOT]: [
    {
      text: "The amount can be fixed later. The start date can't.",
      fixed: "Only the amount can be fixed later.",
    },
    {
      text: "You can change the font. You can't change the layout.",
      fixed: "Only the font is yours to change.",
    },
    {
      text: "The date can move. The budget can't.",
      fixed: "Only the date can move.",
    },
  ],
  [ErrorId.NO_PARALLEL_PAIRS]: [
    {
      text: "A painter learns paint. A sculptor learns stone.",
      fixed: "Painters and sculptors each learn a material.",
    },
    {
      text: "A baker learns flour. A brewer learns yeast.",
      fixed: "Bakers and brewers each learn an ingredient.",
    },
    {
      text: "A pilot trusts instruments. A sailor trusts stars.",
      fixed: "Pilots steer by their instruments, and sailors once steered by the stars.",
    },
  ],
  [ErrorId.NO_HINDSIGHT_CLOSERS]: [
    {
      text: "There was no rule she could have broken, because she never had one to begin with.",
      fixed: "She had no rules to break.",
    },
    {
      text: "The plan failed because nobody wanted it in the first place.",
      fixed: "Nobody wanted the plan, so it failed.",
    },
    {
      text: "He couldn't lose the money, since he never had it to begin with.",
      fixed: "He never had the money, so he couldn't lose it.",
    },
  ],
  [ErrorId.NO_ANSWERED_QUESTIONS]: [
    {
      text: "The result? Chaos.",
      fixed: "The result was chaos.",
    },
    {
      text: "The fix? One line of code.",
      fixed: "The fix took one line of code.",
    },
    {
      text: "Why does this matter? Because the bill doubles every year.",
      fixed: "This matters because the bill doubles every year.",
    },
  ],
  [ErrorId.NO_STAGED_EXAMPLES]: [
    {
      text: "Consider the humble spreadsheet.",
      fixed: "Spreadsheets show the problem well.",
    },
    {
      text: "Consider the average commute.",
      fixed: "The average commute shows the problem.",
    },
    {
      text: "Imagine a city with no traffic lights.",
      fixed: "A city with no traffic lights shows the problem.",
    },
  ],
  [ErrorId.NO_REPEATED_OPENERS]: [
    {
      text: "Ask it for a plan and wait. Ask it for a list of names. Ask it for a joke about cats.",
      fixed: "Ask it for anything: a plan, a list of names or a joke about cats.",
    },
    {
      text: "We tried the app. We tried the website. We tried calling them.",
      fixed: "We tried the app and the website, then we called them.",
    },
    {
      text: "It was late. It was cold. It was raining.",
      fixed: "It was a late, cold night, and rain was falling.",
    },
  ],
  [ErrorId.NO_TRIADS]: [
    {
      text: "The pitch was clear, concise, and compelling.",
      fixed: "The pitch was clear.",
    },
    {
      text: "The new design is fast, reliable, and scalable.",
      fixed: "The new design is fast.",
    },
    {
      text: "The tool is powerful, flexible, and intuitive.",
      fixed: "The tool is flexible.",
    },
  ],
};

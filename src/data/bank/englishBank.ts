import type { Question } from "../../types/exam";

export type RawSeedQuestion = Omit<Question, "fingerprint">;

/**
 * 50 additional Use of English questions (combined with 10 base seeds = 60 total).
 * Includes 10 more questions from the official 2027 JAMB reading text:
 * "Wounds to Wings: A Journey of Reclamation and Rise" by Samuel Adekoya (12 total).
 */
export const EXTRA_ENGLISH_QUESTIONS: RawSeedQuestion[] = [
  // ==================== UTME READING TEXT: WOUNDS TO WINGS (10 NEW = 12 TOTAL) ====================
  {
    id: "ENG-TXT-0003",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Plot & Narrative Sequence",
    difficulty: "easy",
    passage: null,
    prompt: "In Samuel Adekoya's 'Wounds to Wings', during which celebratory family outing does Ade's father suffer a fatal medical emergency?",
    options: {
      A: "A graduation dinner at a coastal resort",
      B: "A celebratory visit to the zoo after Ade's WAEC results",
      C: "A wedding reception in his hometown",
      D: "An inter-house sports competition at Ade's school",
    },
    answer: "B",
    explanation:
      "B is correct because Ade's father, Mr. Mike, suffers a fatal seizure during a celebratory family outing to the zoo following Ade's outstanding WAEC performance (eight As and a B).",
  },
  {
    id: "ENG-TXT-0004",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Characterisation & Relationships",
    difficulty: "medium",
    passage: null,
    prompt: "In 'Wounds to Wings', which character serves as a foil to Ade by choosing crime and armed robbery instead of integrity during hardship?",
    options: {
      A: "Simi",
      B: "Mr. Fredrick",
      C: "Jerry",
      D: "Mr. Mike",
    },
    answer: "C",
    explanation:
      "C ('Jerry') is Ade's childhood friend who yields to fear of failure and quick wealth, attempts to lure Ade into armed robbery, and eventually lands in prison.",
  },
  {
    id: "ENG-TXT-0005",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Plot & Narrative Sequence",
    difficulty: "medium",
    passage: null,
    prompt: "How does Ade help clear Mrs. Bunmi Akintunde's name when she is framed for murder in 'Wounds to Wings'?",
    options: {
      A: "He testifies as an eyewitness who saw the attack inside the courtroom",
      B: "He accidentally records Dominic Otche's audio confession outside her hotel",
      C: "He hires a private investigator using wages saved from hawking",
      D: "He uncovers a forged signature on the hotel's financial ledger",
    },
    answer: "B",
    explanation:
      "B is correct: while sheltering outside the hotel after being thrown out, Ade records Dominic Otche confessing to framing Mrs. Bunmi Akintunde, providing decisive evidence that exonerates her.",
  },
  {
    id: "ENG-TXT-0006",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Literary Devices & Setting",
    difficulty: "easy",
    passage: null,
    prompt: "In the title 'Wounds to Wings', what do the 'wounds' symbolically represent?",
    options: {
      A: "Physical injuries suffered during an automobile crash",
      B: "Grief, exploitation, false accusations, and hardships endured by Ade",
      C: "Architectural damage inflicted on Mrs. Bunmi's hotel",
      D: "Sports injuries sustained by Jerry before dropping out of school",
    },
    answer: "B",
    explanation:
      "B is correct: 'wounds' symbolize the painful adversity, bereavement, abuse, and false accusation Ade suffers, while 'wings' symbolize his eventual rise, redemption, and success.",
  },
  {
    id: "ENG-TXT-0007",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Characterisation & Relationships",
    difficulty: "medium",
    passage: null,
    prompt: "Who sponsors Ade's medical education and adopts him in gratitude after being vindicated in 'Wounds to Wings'?",
    options: {
      A: "Mrs. Deji",
      B: "Mrs. Bunmi Akintunde",
      C: "Mr. Fredrick",
      D: "Uncle Deji",
    },
    answer: "B",
    explanation:
      "B is correct: after Ade's recording saves her from a false murder charge, the grateful widow and hotel owner Mrs. Bunmi Akintunde adopts him and funds his university medical training.",
  },
  {
    id: "ENG-TXT-0008",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Major Themes & Lessons",
    difficulty: "medium",
    passage: null,
    prompt: "What deeply ironic twist at the end of 'Wounds to Wings' highlights the theme of forgiveness and grace?",
    options: {
      A: "Jerry becomes the governor who pardons Dominic Otche",
      B: "Ade performs the eye surgery that restores sight to Mrs. Deji, who had mistreated him",
      C: "Uncle Deji sells the zoo where Mr. Mike collapsed to fund a hospital",
      D: "Simi refuses to speak to Ade after he qualifies as a doctor",
    },
    answer: "B",
    explanation:
      "B is correct: after Mrs. Deji loses her sight, Ade—the nephew she abused and expelled—is the ophthalmologist who operates on her eyes, leading to remorse, apology, and reconciliation.",
  },
  {
    id: "ENG-TXT-0009",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Literary Devices & Setting",
    difficulty: "hard",
    passage: null,
    prompt: "Which narrative point of view and chapter structure does Samuel Adekoya adopt in 'Wounds to Wings'?",
    options: {
      A: "Third-person limited across 18 chapters",
      B: "First-person narrative primarily through Ade across 11 chapters",
      C: "Epistolary format written in 7 letters from Jerry",
      D: "Omniscient narrator presented in 24 short acts",
    },
    answer: "B",
    explanation:
      "B is correct: the novel unfolds over 11 chapters primarily through the first-person narration of Ade Deji, allowing intimate access to his grief, discipline, and reflections.",
  },
  {
    id: "ENG-TXT-0010",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Characterisation & Relationships",
    difficulty: "easy",
    passage: null,
    prompt: "Which cousin loyally supports Ade's studies while he endures harsh treatment in Uncle Deji's household?",
    options: {
      A: "Simi",
      B: "Tolu",
      C: "Kemi",
      D: "Bola",
    },
    answer: "A",
    explanation:
      "A ('Simi') stands by Ade inside Uncle Deji's home and quietly encourages him to keep pursuing his academic goals despite Mrs. Deji's hostility.",
  },
  {
    id: "ENG-TXT-0011",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Major Themes & Lessons",
    difficulty: "medium",
    passage: null,
    prompt: "In Chapter 1 of 'Wounds to Wings', what literary form is Mr. Mike's story of Ara and Agbara used to teach Ade about effort and choices?",
    options: {
      A: "A sonnet",
      B: "A parable",
      C: "An elegy",
      D: "A farce",
    },
    answer: "B",
    explanation:
      "B ('a parable') is correct: Ade's father uses the parable of Ara and Agbara alongside lessons referencing discipline and productivity to impart lasting moral guidance.",
  },
  {
    id: "ENG-TXT-0012",
    subject: "Use of English",
    topic: "UTME Reading Text",
    subtopic: "Characterisation & Relationships",
    difficulty: "medium",
    passage: null,
    prompt: "What role does Mr. Fredrick play in Ade's development in 'Wounds to Wings'?",
    options: {
      A: "He is the corrupt judge presiding over Mrs. Bunmi's trial",
      B: "He is the school counselor and mentor who reinforces goal-setting",
      C: "He is the criminal mastermind who frames Ade at school",
      D: "He is the wealthy uncle who forces Ade to hawk drinks",
    },
    answer: "B",
    explanation:
      "B is correct: Mr. Fredrick serves as a supportive school counselor and mentor who helps Ade maintain focus and structured goals during difficult periods.",
  },

  // ==================== COMPREHENSION & SUMMARY (9 NEW = 10 TOTAL) ====================
  {
    id: "ENG-CMP-0002",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Main Idea & Inference",
    difficulty: "medium",
    passage:
      "Solar mini-grids are transforming rural healthcare clinics across sub-Saharan Africa. Previously, unreliable diesel generators frequently left vaccine refrigerators unpowered overnight, spoiling costly immunization stocks. Today, hybrid battery-backed solar arrays supply steady electricity at a lower operating cost, enabling clinics to extend maternity hours and run diagnostic microscopes reliably.",
    prompt: "According to the passage, what major advantage do solar mini-grids offer rural clinics over diesel generators?",
    options: {
      A: "They eliminate the need for trained nurses at rural clinics.",
      B: "They provide steadier, lower-cost power that protects vaccines and extends clinic services.",
      C: "They allow clinics to manufacture their own vaccines locally.",
      D: "They completely replace battery storage systems.",
    },
    answer: "B",
    explanation:
      "B directly reflects the passage: hybrid solar arrays deliver steady, cheaper power that prevents vaccine spoilage and keeps diagnostic and maternity services running.",
  },
  {
    id: "ENG-CMP-0003",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Author's Tone & Attitude",
    difficulty: "medium",
    passage:
      "Digital payment platforms promised seamless financial inclusion, yet thousands of small traders still absorb hidden transaction fees and delayed reversals during network outages. Until regulators mandate transparent fee schedules and rapid dispute resolution, the promise of a frictionless cashless economy will remain unevenly fulfilled.",
    prompt: "Which word best describes the author's tone toward current digital payment platforms?",
    options: {
      A: "Euphoric",
      B: "Cautiously critical",
      C: "Indifferent",
      D: "Mocking",
    },
    answer: "B",
    explanation:
      "B is correct because the author acknowledges the goal of financial inclusion while calmly pointing out real flaws (hidden fees, slow reversals) that need regulatory reform.",
  },
  {
    id: "ENG-CMP-0004",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Contextual Meaning",
    difficulty: "easy",
    passage:
      "When the drought persisted for a third season, farmers abandoned water-intensive crops and pivoted to hardy sorghum varieties whose deep root systems could survive erratic rainfall.",
    prompt: "As used in the passage, the word 'pivoted' most nearly means:",
    options: {
      A: "rotated mechanically on an axle",
      B: "shifted strategy deliberately",
      C: "complained loudly",
      D: "returned permanently",
    },
    answer: "B",
    explanation:
      "B is correct: in this agricultural context, 'pivoted' means deliberately changed course or adapted strategy from water-intensive crops to drought-resistant sorghum.",
  },
  {
    id: "ENG-CMP-0005",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Logical Deduction",
    difficulty: "medium",
    passage:
      "Every library branch that introduced evening study hours recorded a sharp rise in attendance among secondary school students preparing for national examinations. Branches without reliable backup lighting, however, saw little change in late-afternoon traffic.",
    prompt: "What can be logically inferred from the passage?",
    options: {
      A: "Evening study hours work best when accompanied by dependable lighting.",
      B: "Secondary school students dislike visiting libraries in the morning.",
      C: "All national examinations are now conducted at night.",
      D: "Backup lighting reduces the number of books a library must buy.",
    },
    answer: "A",
    explanation:
      "A is logically supported because attendance rose where evening hours were introduced, whereas poorly lit branches experienced little growth in late-afternoon traffic.",
  },
  {
    id: "ENG-CMP-0006",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Main Idea & Inference",
    difficulty: "medium",
    passage:
      "Critics sometimes dismiss indigenous proverbs as relics of an oral past, yet psychologists note that concise metaphors improve memory retention and moral reasoning. By distilling complex social duties into vivid imagery, proverbs continue to guide community conflict resolution long after formal written statutes arrive.",
    prompt: "What is the central idea of the passage?",
    options: {
      A: "Written statutes should be replaced entirely by proverbs.",
      B: "Indigenous proverbs retain cognitive and social value alongside modern laws.",
      C: "Psychologists have proved oral traditions impair memory.",
      D: "Proverbs are understood only by elderly historians.",
    },
    answer: "B",
    explanation:
      "B summarizes the passage accurately: it defends the enduring cognitive and social usefulness of proverbs even in societies with formal legal codes.",
  },
  {
    id: "ENG-CMP-0007",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Contextual Meaning",
    difficulty: "medium",
    passage:
      "Although the committee's interim report was candid about cost overruns, its final press statement sounded conspicuously evasive when reporters pressed for names of defaulting contractors.",
    prompt: "The word 'evasive' as used in the passage means:",
    options: {
      A: "frank and transparent",
      B: "avoiding a direct answer",
      C: "excessively mathematical",
      D: "legally binding",
    },
    answer: "B",
    explanation:
      "B is correct: 'evasive' contrasts directly with 'candid', indicating that the press statement deliberately dodged clear answers about the defaulting contractors.",
  },
  {
    id: "ENG-CMP-0008",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Author's Tone & Attitude",
    difficulty: "hard",
    passage:
      "To evaluate a coastal restoration project solely by how many seedlings were planted during a photo opportunity is to mistake spectacle for stewardship. True success is measured five years later by whether the mangrove roots have survived the tides and sheltered juvenile fish.",
    prompt: "Which statement best captures the author's attitude?",
    options: {
      A: "The author values measurable long-term ecological outcomes over publicity events.",
      B: "The author opposes planting mangroves in coastal regions.",
      C: "The author believes five years is too short to plant seedlings.",
      D: "The author prefers photography competitions to marine biology.",
    },
    answer: "A",
    explanation:
      "A is correct: the author criticizes superficial 'spectacle' (photo opportunities) and champions durable ecological survival as the true test of stewardship.",
  },
  {
    id: "ENG-CMP-0009",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Logical Deduction",
    difficulty: "easy",
    passage:
      "Cold-chain logistics require insulated containers, calibrated thermometers, and rapid handoffs at transit hubs. If any single link fails, perishable agricultural produce can lose half its market value before reaching urban buyers.",
    prompt: "What does the passage emphasize about cold-chain logistics?",
    options: {
      A: "Insulated containers alone guarantee zero spoilage.",
      B: "Every stage in the chain must function properly to preserve produce value.",
      C: "Urban buyers prefer spoiled produce at lower prices.",
      D: "Thermometers are only necessary for ocean voyages.",
    },
    answer: "B",
    explanation:
      "B accurately captures the warning that 'if any single link fails', produce loses significant market value.",
  },
  {
    id: "ENG-CMP-0010",
    subject: "Use of English",
    topic: "Comprehension & Summary",
    subtopic: "Main Idea & Inference",
    difficulty: "medium",
    passage:
      "Peer-reviewed journals do not guarantee infallibility; rather, they act as a filter that exposes flawed methods to scrutiny before findings influence public policy. When an error slips through, the scientific community corrects it through replication and retraction.",
    prompt: "Which summary sentence best fits the passage?",
    options: {
      A: "Peer review is a self-correcting safeguard rather than a guarantee of perfection.",
      B: "Retracted articles prove scientific research is completely unreliable.",
      C: "Public policy should never consult peer-reviewed journals.",
      D: "Replication prevents scientists from ever publishing new theories.",
    },
    answer: "A",
    explanation:
      "A captures the exact balance of the passage: peer review filters errors and relies on replication and retraction to correct mistakes over time.",
  },

  // ==================== CLOZE PASSAGE & REGISTER (7 NEW = 8 TOTAL) ====================
  {
    id: "ENG-CLZ-0002",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Legal & Governance Register",
    difficulty: "medium",
    passage:
      "After hearing arguments from both the defense and prosecution, the presiding judge adjourned the sitting and announced that the court would deliver its final _____ on Friday.",
    prompt: "Choose the most appropriate legal term to fill the blank.",
    options: {
      A: "prescription",
      B: "verdict",
      C: "dividend",
      D: "hypothesis",
    },
    answer: "B",
    explanation:
      "B ('verdict') is the appropriate courtroom term for a formal decision/judgment on a case. 'Prescription' is medical, 'dividend' is financial, and 'hypothesis' is scientific.",
  },
  {
    id: "ENG-CLZ-0003",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Commerce & Finance Register",
    difficulty: "easy",
    passage:
      "At the end of the profitable financial year, the board of directors recommended distributing an interim _____ to all registered shareholders.",
    prompt: "Select the word that best completes the blank in the finance passage.",
    options: {
      A: "dividend",
      B: "bail",
      C: "diagnosis",
      D: "syllabus",
    },
    answer: "A",
    explanation:
      "A ('dividend') is the share of company profits distributed to shareholders. The other options belong to law, medicine, and education.",
  },
  {
    id: "ENG-CLZ-0004",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Medical & Health Register",
    difficulty: "medium",
    passage:
      "Because the patient exhibited persistent fever and joint pain, the physician ordered a full blood count to confirm the provisional _____ before beginning targeted therapy.",
    prompt: "Pick the most suitable word for the medical context.",
    options: {
      A: "manifesto",
      B: "diagnosis",
      C: "invoice",
      D: "clause",
    },
    answer: "B",
    explanation:
      "B ('diagnosis') refers to identifying a disease or condition from symptoms and laboratory tests.",
  },
  {
    id: "ENG-CLZ-0005",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Legal & Governance Register",
    difficulty: "medium",
    passage:
      "During the parliamentary debate, opposition lawmakers tabled a formal _____ proposing stricter oversight of public procurement contracts.",
    prompt: "Choose the most fitting word to complete the governance passage.",
    options: {
      A: "amendment",
      B: "soliloquy",
      C: "reagent",
      D: "choreography",
    },
    answer: "A",
    explanation:
      "A ('amendment') is standard parliamentary register for a formal change or addition proposed to a bill or motion.",
  },
  {
    id: "ENG-CLZ-0006",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Commerce & Finance Register",
    difficulty: "medium",
    passage:
      "When the exporter shipped the cocoa beans to Rotterdam, the carrier issued a _____ serving as both a receipt for the cargo and a document of title.",
    prompt: "Select the accurate shipping/trade term.",
    options: {
      A: "bill of lading",
      B: "birth certificate",
      C: "search warrant",
      D: "medical report",
    },
    answer: "A",
    explanation:
      "A ('bill of lading') is the classic international trade document serving as receipt of goods, contract of carriage, and document of title.",
  },
  {
    id: "ENG-CLZ-0007",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Academic & Scientific Register",
    difficulty: "medium",
    passage:
      "In a controlled experiment, keeping temperature and light intensity uniform ensures that the independent variable alone accounts for the observed effect, reducing experimental _____.",
    prompt: "Pick the word that best fits the scientific passage.",
    options: {
      A: "bias",
      B: "tariff",
      C: "alimony",
      D: "sonnet",
    },
    answer: "A",
    explanation:
      "A ('bias') refers to systematic error or confounding influence in experimental design.",
  },
  {
    id: "ENG-CLZ-0008",
    subject: "Use of English",
    topic: "Cloze Passage & Register",
    subtopic: "Medical & Health Register",
    difficulty: "easy",
    passage:
      "To curb the outbreak rapidly, health authorities launched a door-to-door _____ campaign targeting children under five.",
    prompt: "Choose the best word to fill the blank.",
    options: {
      A: "immunization",
      B: "litigation",
      C: "devaluation",
      D: "censorship",
    },
    answer: "A",
    explanation:
      "A ('immunization') is the medical term for protecting populations against infectious outbreaks through vaccination.",
  },

  // ==================== LEXIS & STRUCTURE (11 NEW = 14 TOTAL) ====================
  {
    id: "ENG-LEX-0004",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Concord & Subject-Verb Agreement",
    difficulty: "medium",
    passage: null,
    prompt: "The manager, together with her three regional assistants, _____ scheduled to inspect the warehouse tomorrow.",
    options: {
      A: "are",
      B: "is",
      C: "were",
      D: "have been",
    },
    answer: "B",
    explanation:
      "B ('is') agrees with the main singular subject 'The manager'. Phrases introduced by 'together with' are parenthetical and do not alter verb number.",
  },
  {
    id: "ENG-LEX-0005",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Tense & Aspect",
    difficulty: "medium",
    passage: null,
    prompt: "By the time the governor arrives at the stadium, the choir _____ the national anthem twice.",
    options: {
      A: "will sing",
      B: "will have sung",
      C: "sang",
      D: "is singing",
    },
    answer: "B",
    explanation:
      "B ('will have sung') uses the future perfect tense to describe an action completed before a specified future moment ('By the time the governor arrives').",
  },
  {
    id: "ENG-LEX-0006",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Prepositions & Phrasal Verbs",
    difficulty: "medium",
    passage: null,
    prompt: "Every candidate is expected to abide _____ the instructions printed on the examination screen.",
    options: {
      A: "with",
      B: "by",
      C: "to",
      D: "for",
    },
    answer: "B",
    explanation:
      "B ('by') is the correct fixed preposition with 'abide' ('abide by' = obey or follow rules).",
  },
  {
    id: "ENG-LEX-0007",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Clause & Sentence Transformation",
    difficulty: "hard",
    passage: null,
    prompt: "Hardly had the referee blown the final whistle _____ the spectators surged onto the pitch.",
    options: {
      A: "than",
      B: "when",
      C: "while",
      D: "so",
    },
    answer: "B",
    explanation:
      "B ('when') correctly pairs with 'Hardly had...'. ('No sooner had...' pairs with 'than'.)",
  },
  {
    id: "ENG-LEX-0008",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Question Tags & Modals",
    difficulty: "easy",
    passage: null,
    prompt: "I am eligible to sit for the UTME this year, _____?",
    options: {
      A: "amn't I",
      B: "aren't I",
      C: "isn't I",
      D: "don't I",
    },
    answer: "B",
    explanation:
      "B ('aren't I') is the standard English negative question tag for 'I am...'.",
  },
  {
    id: "ENG-LEX-0009",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Concord & Subject-Verb Agreement",
    difficulty: "medium",
    passage: null,
    prompt: "A bouquet of fresh hibiscus flowers _____ placed on the podium before the keynote address.",
    options: {
      A: "was",
      B: "were",
      C: "are",
      D: "have been",
    },
    answer: "A",
    explanation:
      "A ('was') agrees with the singular head noun 'bouquet', not the plural noun 'flowers' inside the prepositional phrase.",
  },
  {
    id: "ENG-LEX-0010",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Tense & Aspect",
    difficulty: "medium",
    passage: null,
    prompt: "If Tunde _____ harder last semester, he would have passed the calculus paper easily.",
    options: {
      A: "studied",
      B: "had studied",
      C: "studies",
      D: "would study",
    },
    answer: "B",
    explanation:
      "B ('had studied') forms the correct third conditional structure ('If + past perfect, ... would have + past participle').",
  },
  {
    id: "ENG-LEX-0011",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Prepositions & Phrasal Verbs",
    difficulty: "easy",
    passage: null,
    prompt: "She is very proficient _____ statistical modeling and spreadsheet automation.",
    options: {
      A: "in",
      B: "on",
      C: "by",
      D: "with",
    },
    answer: "A",
    explanation:
      "A ('in') collocates properly with 'proficient' ('proficient in' a skill or field).",
  },
  {
    id: "ENG-LEX-0012",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Clause & Sentence Transformation",
    difficulty: "medium",
    passage: null,
    prompt: "It is high time the council _____ the dilapidated bridge linking the two towns.",
    options: {
      A: "repairs",
      B: "repaired",
      C: "repair",
      D: "will repair",
    },
    answer: "B",
    explanation:
      "B ('repaired') is required because expressions like 'It is high time...' take the past subjunctive (simple past form) to show urgent overdue action.",
  },
  {
    id: "ENG-LEX-0013",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Prepositions & Phrasal Verbs",
    difficulty: "medium",
    passage: null,
    prompt: "I look forward to _____ your feedback on the draft proposal next week.",
    options: {
      A: "receive",
      B: "receiving",
      C: "received",
      D: "be receive",
    },
    answer: "B",
    explanation:
      "B ('receiving') is correct because 'to' in 'look forward to' is a preposition and must be followed by a gerund (-ing form).",
  },
  {
    id: "ENG-LEX-0014",
    subject: "Use of English",
    topic: "Lexis & Structure",
    subtopic: "Concord & Subject-Verb Agreement",
    difficulty: "medium",
    passage: null,
    prompt: "Each of the contestants _____ handed a sealed envelope containing the final quiz topic.",
    options: {
      A: "were",
      B: "was",
      C: "are",
      D: "have been",
    },
    answer: "B",
    explanation:
      "B ('was') is correct because 'Each' is always grammatically singular and requires a singular verb.",
  },

  // ==================== SYNONYMS, ANTONYMS & IDIOMS (6 NEW = 8 TOTAL) ====================
  {
    id: "ENG-VOC-0003",
    subject: "Use of English",
    topic: "Synonyms, Antonyms & Idioms",
    subtopic: "Nearest in Meaning",
    difficulty: "medium",
    passage: null,
    prompt: "Choose the word nearest in meaning to 'meticulous': The pharmacist kept meticulous records of every controlled substance.",
    options: {
      A: "careless",
      B: "thorough",
      C: "hasty",
      D: "obscure",
    },
    answer: "B",
    explanation:
      "B ('thorough') closely matches 'meticulous' (showing great attention to precision and detail).",
  },
  {
    id: "ENG-VOC-0004",
    subject: "Use of English",
    topic: "Synonyms, Antonyms & Idioms",
    subtopic: "Opposite in Meaning",
    difficulty: "medium",
    passage: null,
    prompt: "Choose the word most nearly opposite in meaning to 'reluctant': Although Kemi was reluctant to join the debate team, her twin brother was _____.",
    options: {
      A: "hesitant",
      B: "eager",
      C: "cautious",
      D: "anxious",
    },
    answer: "B",
    explanation:
      "B ('eager') is the direct antonym of 'reluctant' (unwilling or hesitant).",
  },
  {
    id: "ENG-VOC-0005",
    subject: "Use of English",
    topic: "Synonyms, Antonyms & Idioms",
    subtopic: "Idiomatic Expressions",
    difficulty: "easy",
    passage: null,
    prompt: "After losing twice in the regional qualifiers, the team decided to 'throw in the towel'. This means they decided to:",
    options: {
      A: "launder their uniforms before the next match",
      B: "admit defeat and stop trying",
      C: "celebrate an unexpected victory",
      D: "switch coaches immediately",
    },
    answer: "B",
    explanation:
      "B is correct: 'throw in the towel' originates from boxing and means to concede defeat or quit.",
  },
  {
    id: "ENG-VOC-0006",
    subject: "Use of English",
    topic: "Synonyms, Antonyms & Idioms",
    subtopic: "Nearest in Meaning",
    difficulty: "hard",
    passage: null,
    prompt: "Choose the option nearest in meaning to 'ephemeral': Fame gained solely through viral rumors is often ephemeral.",
    options: {
      A: "permanent",
      B: "short-lived",
      C: "lucrative",
      D: "controversial",
    },
    answer: "B",
    explanation:
      "B ('short-lived') matches 'ephemeral' (lasting for only a very brief time).",
  },
  {
    id: "ENG-VOC-0007",
    subject: "Use of English",
    topic: "Synonyms, Antonyms & Idioms",
    subtopic: "Opposite in Meaning",
    difficulty: "medium",
    passage: null,
    prompt: "Choose the word most nearly opposite in meaning to 'abundant': Rainfall is abundant in the rainforest belt, unlike the _____ conditions of the desert.",
    options: {
      A: "plentiful",
      B: "scarce",
      C: "lush",
      D: "ample",
    },
    answer: "B",
    explanation:
      "B ('scarce') is opposite in meaning to 'abundant' (existing in large quantities).",
  },
  {
    id: "ENG-VOC-0008",
    subject: "Use of English",
    topic: "Synonyms, Antonyms & Idioms",
    subtopic: "Appropriate Word Choice",
    difficulty: "medium",
    passage: null,
    prompt: "Choose the best word: The principal delivered a _____ speech that lasted less than three minutes yet inspired the entire hall.",
    options: {
      A: "verbose",
      B: "concise",
      C: "monotonous",
      D: "ambiguous",
    },
    answer: "B",
    explanation:
      "B ('concise') means giving a lot of information clearly in a few words, matching a brief yet inspiring speech.",
  },

  // ==================== ORAL FORMS (7 NEW = 8 TOTAL) ====================
  {
    id: "ENG-ORL-0002",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Vowel & Consonant Sounds",
    difficulty: "medium",
    passage: null,
    prompt: "Identify the word that has the same vowel sound as the underlined letters in 'sEAt'.",
    options: {
      A: "sit",
      B: "key",
      C: "bet",
      D: "cat",
    },
    answer: "B",
    explanation:
      "B ('key') shares the long front vowel sound /i:/ found in 'seat'. 'Sit' has short /ɪ/, 'bet' has /e/, and 'cat' has /æ/.",
  },
  {
    id: "ENG-ORL-0003",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Rhymes & Sound Contrast",
    difficulty: "medium",
    passage: null,
    prompt: "Choose the word that rhymes with 'quay'.",
    options: {
      A: "bay",
      B: "key",
      C: "boy",
      D: "say",
    },
    answer: "B",
    explanation:
      "B ('key') rhymes with 'quay', because both are pronounced /ki:/.",
  },
  {
    id: "ENG-ORL-0004",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Vowel & Consonant Sounds",
    difficulty: "medium",
    passage: null,
    prompt: "Identify the word with the same consonant sound as the underlined letter in 'CHef'.",
    options: {
      A: "chair",
      B: "shoe",
      C: "school",
      D: "chalk",
    },
    answer: "B",
    explanation:
      "B ('shoe') has the voiceless palato-alveolar fricative /ʃ/, the same initial sound as in 'chef' (/ʃef/). 'Chair' and 'chalk' start with /tʃ/, and 'school' with /sk/.",
  },
  {
    id: "ENG-ORL-0005",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Word Stress",
    difficulty: "hard",
    passage: null,
    prompt: "Identify the word with primary stress on the THIRD syllable.",
    options: {
      A: "DE-mo-crat",
      B: "de-MOC-ra-cy",
      C: "dem-o-CRAT-ic",
      D: "POL-i-tics",
    },
    answer: "C",
    explanation:
      "C ('dem-o-CRAT-ic') places primary stress on the third syllable '-CRAT-', right before the '-ic' suffix.",
  },
  {
    id: "ENG-ORL-0006",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Emphatic & Sentence Stress",
    difficulty: "medium",
    passage: null,
    prompt: "In 'ADA bought the green textbook yesterday' (stress on ADA), which question does this sentence answer?",
    options: {
      A: "Did Ada sell the green textbook yesterday?",
      B: "Who bought the green textbook yesterday?",
      C: "Which textbook did Ada buy yesterday?",
      D: "When did Ada buy the green textbook?",
    },
    answer: "B",
    explanation:
      "B is correct because emphatic stress on 'ADA' highlights the subject/buyer in contrast to someone else.",
  },
  {
    id: "ENG-ORL-0007",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Vowel & Consonant Sounds",
    difficulty: "easy",
    passage: null,
    prompt: "Which of these words contains a silent 'b'?",
    options: {
      A: "cabin",
      B: "debt",
      C: "ribbon",
      D: "habit",
    },
    answer: "B",
    explanation:
      "B ('debt') is pronounced /det/ with a silent 'b'.",
  },
  {
    id: "ENG-ORL-0008",
    subject: "Use of English",
    topic: "Oral Forms",
    subtopic: "Rhymes & Sound Contrast",
    difficulty: "medium",
    passage: null,
    prompt: "Choose the word that rhymes with 'plough'.",
    options: {
      A: "cough",
      B: "bough",
      C: "though",
      D: "tough",
    },
    answer: "B",
    explanation:
      "B ('bough') ends in the diphthong /aʊ/, rhyming with 'plough' (/plaʊ/).",
  },
];

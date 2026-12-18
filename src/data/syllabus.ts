import type { ReadingTextConfig, SubjectConfig, SubjectName } from "../types/exam";

export const DEFAULT_READING_TEXT: ReadingTextConfig = {
  title: "Wounds to Wings: A Journey of Reclamation and Rise",
  author: "Samuel Adekoya",
  synopsis:
    "11-chapter prescribed UTME narrative following Ade, a brilliant student aspiring to become an ophthalmologist whose life is reshaped after his father suffers a fatal medical emergency during a family celebratory outing to the zoo following Ade's stellar WAEC results. Key figures include Ade (first-person narrator), Ade's late father (who taught lessons on time management, Picasso, Warren Buffett, and the metaphorical Ara and Agbara), supportive Uncle Deji, school friend Jerry (struggling with addiction and fear of failure), Mrs. Bunmi (central to a legal trial on truth and justice), and mentor Mr. Fredrick. Major themes: resilience, discipline and time management, integrity, gratitude, and transforming adversity into growth.",
  updatedAt: Date.now(),
};

export const SUBJECT_LIST: SubjectConfig[] = [
  {
    name: "Use of English",
    code: "ENG",
    slug: "use-of-english",
    utmeMockCount: 60,
    totalQuota: 1000,
    topics: [
      {
        name: "Comprehension & Summary",
        code: "CMP",
        quota: 200,
        requiresPassage: true,
        subtopics: ["Main Idea & Inference", "Author's Tone & Attitude", "Contextual Meaning", "Logical Deduction"],
      },
      {
        name: "Cloze Passage & Register",
        code: "CLZ",
        quota: 150,
        requiresPassage: true,
        subtopics: ["Academic & Scientific Register", "Legal & Governance Register", "Medical & Health Register", "Commerce & Finance Register"],
      },
      {
        name: "Lexis & Structure",
        code: "LEX",
        quota: 250,
        subtopics: ["Concord & Subject-Verb Agreement", "Tense & Aspect", "Prepositions & Phrasal Verbs", "Clause & Sentence Transformation", "Question Tags & Modals"],
      },
      {
        name: "Synonyms, Antonyms & Idioms",
        code: "VOC",
        quota: 150,
        subtopics: ["Nearest in Meaning", "Opposite in Meaning", "Idiomatic Expressions", "Appropriate Word Choice"],
      },
      {
        name: "Oral Forms",
        code: "ORL",
        quota: 125,
        subtopics: ["Vowel & Consonant Sounds", "Rhymes & Sound Contrast", "Word Stress", "Emphatic & Sentence Stress"],
      },
      {
        name: "UTME Reading Text",
        code: "TXT",
        quota: 125,
        subtopics: ["Plot & Narrative Sequence", "Characterisation & Relationships", "Major Themes & Lessons", "Literary Devices & Setting"],
      },
    ],
  },
  {
    name: "Mathematics",
    code: "MTH",
    slug: "mathematics",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Number Bases, Indices & Logarithms",
        code: "NUM",
        quota: 150,
        subtopics: ["Number Bases & Conversions", "Laws of Indices", "Logarithms & Change of Base", "Surds & Rationalization"],
      },
      {
        name: "Algebraic Equations & Polynomials",
        code: "ALG",
        quota: 200,
        subtopics: ["Linear & Simultaneous Equations", "Quadratic Equations & Roots", "Inequalities & Variations", "Remainder & Factor Theorems"],
      },
      {
        name: "Sequences, Matrices & Sets",
        code: "SEQ",
        quota: 125,
        subtopics: ["Arithmetic & Geometric Progressions", "Set Theory & Venn Diagrams", "Matrices & Determinants", "Binary Operations"],
      },
      {
        name: "Geometry & Coordinate Geometry",
        code: "GEO",
        quota: 150,
        subtopics: ["Circle Theorems & Polygons", "Parallel Lines & Triangles", "Gradient, Midpoint & Distance", "Equation of Straight Lines & Loci"],
      },
      {
        name: "Trigonometry & Mensuration",
        code: "TRG",
        quota: 150,
        subtopics: ["Trigonometric Ratios & Identities", "Angles of Elevation & Depression", "Bearings", "Areas & Volumes of Solids"],
      },
      {
        name: "Differential & Integral Calculus",
        code: "CAL",
        quota: 125,
        subtopics: ["Limits & Differentiation", "Maxima, Minima & Tangents", "Indefinite & Definite Integration", "Area Under Curves"],
      },
      {
        name: "Statistics & Probability",
        code: "STA",
        quota: 100,
        subtopics: ["Mean, Median, Mode & Variance", "Histograms & Pie Charts", "Permutations & Combinations", "Probability & Independent Events"],
      },
    ],
  },
  {
    name: "Biology",
    code: "BIO",
    slug: "biology",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Variety of Organisms & Cell Biology",
        code: "CEL",
        quota: 175,
        subtopics: ["Cell Structure & Organelles", "Osmosis, Diffusion & Active Transport", "Classification & Kingdoms", "Viruses, Bacteria & Protists"],
      },
      {
        name: "Nutrition, Transport & Respiration",
        code: "NUT",
        quota: 200,
        subtopics: ["Photosynthesis & Mineral Nutrition", "Mammalian Digestion & Enzymes", "Circulatory System & Xylem/Phloem", "Aerobic & Anaerobic Respiration"],
      },
      {
        name: "Excretion, Coordination & Homeostasis",
        code: "HOM",
        quota: 175,
        subtopics: ["Kidney & Nephron Function", "Nervous System & Sense Organs", "Endocrine Hormones", "Tropisms & Auxins in Plants"],
      },
      {
        name: "Reproduction & Development",
        code: "REP",
        quota: 150,
        subtopics: ["Mitosis & Meiosis", "Asexual & Sexual Reproduction", "Flower Structure & Pollination", "Mammalian Reproductive System"],
      },
      {
        name: "Genetics, Variation & Evolution",
        code: "GEN",
        quota: 150,
        subtopics: ["Mendelian Inheritance & Crosses", "Sex Linkage & Blood Groups", "Mutation & Continuous/Discontinuous Variation", "Theories of Evolution"],
      },
      {
        name: "Ecology & Conservation",
        code: "ECO",
        quota: 150,
        subtopics: ["Food Chains, Webs & Energy Pyramids", "Biomes & Ecological Succession", "Population Dynamics & Competition", "Pollution & Natural Resource Conservation"],
      },
    ],
  },
  {
    name: "Chemistry",
    code: "CHM",
    slug: "chemistry",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Atomic Structure, Periodicity & Bonding",
        code: "ATM",
        quota: 175,
        subtopics: ["Quantum Numbers & Electron Configuration", "Periodic Trends", "Ionic, Covalent & Metallic Bonding", "Intermolecular Forces & Hybridization"],
      },
      {
        name: "Stoichiometry, Gas Laws & Matter",
        code: "STC",
        quota: 175,
        subtopics: ["Mole Concept & Empirical Formula", "Boyle's, Charles' & Ideal Gas Laws", "Graham's Law & Dalton's Law", "Separation Techniques"],
      },
      {
        name: "Acids, Bases, Salts & Volumetric Analysis",
        code: "ACD",
        quota: 150,
        subtopics: ["pH, pOH & Indicators", "Titration Calculations", "Hydrolysis & Buffer Solutions", "Solubility & Salt Preparation"],
      },
      {
        name: "Thermochemistry, Kinetics & Equilibrium",
        code: "KIN",
        quota: 150,
        subtopics: ["Enthalpy, Entropy & Free Energy", "Rates of Reaction & Catalysts", "Le Chatelier's Principle", "Equilibrium Constants Kc & Kp"],
      },
      {
        name: "Electrochemistry & Redox",
        code: "ELC",
        quota: 125,
        subtopics: ["Oxidation Numbers & Balancing", "Electrochemical Cells & EMF", "Faraday's Laws of Electrolysis", "Corrosion & Prevention"],
      },
      {
        name: "Inorganic & Organic Chemistry",
        code: "ORG",
        quota: 225,
        subtopics: ["Alkanes, Alkenes & Alkynes", "Alkanols, Alkanoic Acids & Esters", "Polymers, Carbohydrates & Proteins", "Extraction of Metals & Non-Metals"],
      },
    ],
  },
  {
    name: "Physics",
    code: "PHY",
    slug: "physics",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Measurements, Vectors & Kinematics",
        code: "KIN",
        quota: 150,
        subtopics: ["Dimensional Analysis & Instruments", "Scalar & Vector Resolution", "Equations of Linear Motion", "Projectiles & Circular Motion"],
      },
      {
        name: "Dynamics, Energy & Machines",
        code: "DYN",
        quota: 175,
        subtopics: ["Newton's Laws & Momentum", "Work, Energy & Power", "Simple Machines & Efficiency", "Equilibrium, Moments & Elasticity"],
      },
      {
        name: "Thermal Physics & Gas Laws",
        code: "THM",
        quota: 150,
        subtopics: ["Thermometry & Thermal Expansion", "Specific Heat & Latent Heat", "Heat Transfer Mechanisms", "Kinetic Theory & Real/Ideal Gases"],
      },
      {
        name: "Waves, Sound & Optics",
        code: "WAV",
        quota: 175,
        subtopics: ["Wave Equations & Interference", "Reflection & Refraction in Lenses/Mirrors", "Dispersion & Optical Instruments", "Sound Waves, Resonance & Pipes"],
      },
      {
        name: "Electricity & Magnetism",
        code: "ELM",
        quota: 200,
        subtopics: ["Coulomb's Law & Capacitors", "Ohm's Law, Circuits & Cells", "Electromagnetic Induction & Transformers", "A.C. Circuits & Impedance"],
      },
      {
        name: "Modern & Nuclear Physics",
        code: "MOD",
        quota: 150,
        subtopics: ["Photoelectric Effect & X-Rays", "Atomic Models & Energy Levels", "Radioactivity & Half-Life", "Semiconductors & Diodes"],
      },
    ],
  },
  {
    name: "Economics",
    code: "ECO",
    slug: "economics",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Basic Concepts, Demand & Supply",
        code: "BAS",
        quota: 200,
        subtopics: ["Scarcity, Choice & Opportunity Cost", "Utility & Consumer Behaviour", "Demand, Supply & Price Determination", "Elasticity of Demand & Supply"],
      },
      {
        name: "Production, Costs & Market Structures",
        code: "PRD",
        quota: 175,
        subtopics: ["Factors of Production & Scale", "Short-Run & Long-Run Cost Curves", "Perfect Competition & Monopoly", "Oligopoly & Monopolistic Competition"],
      },
      {
        name: "National Income, Money & Banking",
        code: "NAT",
        quota: 175,
        subtopics: ["GDP, GNP & Income Measurement", "Multiplier & Circular Flow", "Functions of Money & Demand for Money", "Central Bank & Commercial Banking"],
      },
      {
        name: "Public Finance & Inflation",
        code: "FIN",
        quota: 150,
        subtopics: ["Taxation Principles & Incidence", "Fiscal Policy & National Debt", "Types & Control of Inflation", "Unemployment & Monetary Policy"],
      },
      {
        name: "Agriculture, Industry & Population",
        code: "DEV",
        quota: 150,
        subtopics: ["Agricultural Policies & Marketing Boards", "Industrialization & Location of Firms", "Malthusian Theory & Population Census", "Petroleum & Nigerian Economy"],
      },
      {
        name: "International Trade & Integration",
        code: "INT",
        quota: 150,
        subtopics: ["Comparative Advantage", "Balance of Payments & Exchange Rates", "Tariffs & Trade Restrictions", "ECOWAS, AfDB & WTO"],
      },
    ],
  },
  {
    name: "Government",
    code: "GOV",
    slug: "government",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Basic Concepts & Ideologies",
        code: "CON",
        quota: 175,
        subtopics: ["Power, Authority & Legitimacy", "Sovereignty & Rule of Law", "Democracy, Socialism & Capitalism", "Fascism, Feudalism & Communalism"],
      },
      {
        name: "Systems & Arms of Government",
        code: "SYS",
        quota: 175,
        subtopics: ["Presidential vs Parliamentary Systems", "Unitary, Federal & Confederal States", "Legislature, Executive & Judiciary", "Separation of Powers & Checks"],
      },
      {
        name: "Pre-Colonial & Colonial Nigeria",
        code: "COL",
        quota: 150,
        subtopics: ["Hausa/Fulani, Yoruba & Igbo Systems", "Indirect Rule Policy", "Nationalism & Constitutional Conferences", "Clifford to Lyttleton Constitutions"],
      },
      {
        name: "Post-Independence & Federalism",
        code: "FED",
        quota: 200,
        subtopics: ["1960, 1963, 1979 & 1999 Constitutions", "Revenue Allocation & State Creation", "Military Rule in Nigeria", "Local Government Reforms"],
      },
      {
        name: "Parties, Elections & Public Opinion",
        code: "PAR",
        quota: 150,
        subtopics: ["Party Systems & Electoral Commissions", "Franchise & Electoral Systems", "Pressure Groups & Civil Service", "Public Corporations & Mass Media"],
      },
      {
        name: "Foreign Policy & Global Bodies",
        code: "FOR",
        quota: 150,
        subtopics: ["Nigerian Foreign Policy & Africa as Centerpiece", "ECOWAS & African Union", "United Nations & Commonwealth", "OPEC & Non-Aligned Movement"],
      },
    ],
  },
  {
    name: "Literature-in-English",
    code: "LIT",
    slug: "literature-in-english",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Literary Appreciation & Figures of Speech",
        code: "FIG",
        quota: 225,
        subtopics: ["Metaphor, Simile & Personification", "Irony, Oxymoron & Paradox", "Satire, Allegory & Symbolism", "Sound Devices & Prosody"],
      },
      {
        name: "Drama Principles & Prescribed Plays",
        code: "DRM",
        quota: 200,
        subtopics: ["Tragedy, Comedy & Tragicomedy", "Plot, Catharsis & Hamartia", "Stagecraft, Soliloquy & Aside", "Character Motivation & Dramatic Irony"],
      },
      {
        name: "Prose Principles & Fiction",
        code: "PRS",
        quota: 225,
        subtopics: ["Narrative Point of View", "Plot Structure & Foreshadowing", "Setting, Mood & Atmosphere", "African & Non-African Prose Traditions"],
      },
      {
        name: "Poetry Principles & Poetic Devices",
        code: "POE",
        quota: 200,
        subtopics: ["Sonnet, Ode, Elegy & Ballad", "Meter, Rhyme Scheme & Enjambment", "Imagery & Diction", "Theme & Persona Analysis"],
      },
      {
        name: "Unseen Prose & Poetry",
        code: "UNS",
        quota: 150,
        requiresPassage: true,
        subtopics: ["Unseen Poem Interpretation", "Unseen Prose Tone & Style", "Contextual Figurative Language", "Thematic Inference"],
      },
    ],
  },
  {
    name: "Commerce",
    code: "COM",
    slug: "commerce",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Nature of Commerce & Production",
        code: "NAT",
        quota: 150,
        subtopics: ["Aids to Trade", "Division of Labour & Specialization", "Types of Occupation", "Forms & Stages of Production"],
      },
      {
        name: "Home & Foreign Trade",
        code: "TRD",
        quota: 200,
        subtopics: ["Retailers, Wholesalers & Channels", "Modern Retailing & E-Commerce", "Export/Import Documents (Bill of Lading)", "Customs Authority & Free Trade Zones"],
      },
      {
        name: "Business Units & Stock Exchange",
        code: "BUS",
        quota: 200,
        subtopics: ["Sole Proprietorship & Partnership", "Limited Liability Companies", "Cooperative Societies & Public Enterprises", "Capital Market & Stock Exchange Speculators"],
      },
      {
        name: "Banking, Insurance & Credit",
        code: "BNK",
        quota: 175,
        subtopics: ["Cheques, Electronic Banking & CBN", "Principles of Insurance (Indemnity, Utmost Good Faith)", "Types of Insurance Policies", "Hire Purchase, Deferred Payment & Credit"],
      },
      {
        name: "Transport, Warehousing & Communication",
        code: "LOG",
        quota: 150,
        subtopics: ["Modes of Transport & Containerization", "Types & Functions of Warehouses", "Postal & Digital Business Communication", "Tourism & Hospitality Trade"],
      },
      {
        name: "Marketing, Consumerism & Commercial Law",
        code: "MKT",
        quota: 125,
        subtopics: ["Marketing Mix (4Ps) & Advertising", "Consumer Protection Agencies (FCCPC, NAFDAC)", "Law of Contract & Agency", "Sale of Goods Act"],
      },
    ],
  },
  {
    name: "Christian Religious Studies (CRS)",
    code: "CRS",
    slug: "christian-religious-studies",
    utmeMockCount: 40,
    totalQuota: 1000,
    topics: [
      {
        name: "Sovereignty of God & Creation",
        code: "SOV",
        quota: 150,
        subtopics: ["Creation Accounts & Covenant", "God's Sovereignty in Jonah & Daniel", "Call of Abraham & Joseph's Leadership", "Obedience & Disobedience (Adam, Saul)"],
      },
      {
        name: "Leadership in Israel",
        code: "LDR",
        quota: 200,
        subtopics: ["Moses & the Exodus", "Joshua, Deborah & Gideon", "Eli, Samuel & Saul", "David & Solomon's Reign"],
      },
      {
        name: "Prophets, Exile & Restoration",
        code: "PRP",
        quota: 175,
        subtopics: ["Elijah, Elisha & Mount Carmel", "Amos & Hosea on Social Justice", "Isaiah, Jeremiah & Ezekiel", "Nehemiah & Ezra's Return from Exile"],
      },
      {
        name: "The Gospels & Jesus' Ministry",
        code: "GOS",
        quota: 200,
        subtopics: ["Nativity, Baptism & Temptation", "Sermon on the Mount & Discipleship", "Parables of the Kingdom & Compassion", "Miracles & Authority of Jesus"],
      },
      {
        name: "Passion, Resurrection & Early Church",
        code: "ACT",
        quota: 150,
        subtopics: ["Last Supper, Trial & Crucifixion", "Resurrection & Great Commission", "Pentecost & Peter's Ministry", "Stephen, Philip & Paul's Missionary Journeys"],
      },
      {
        name: "Epistles & Christian Living",
        code: "EPI",
        quota: 125,
        subtopics: ["Justification by Faith (Romans & Galatians)", "Spiritual Gifts & Love (1 Corinthians)", "Christian Civic Responsibility & Persecution", "Second Coming & Resurrection of the Dead"],
      },
    ],
  },
];

export const SUBJECT_MAP: Record<SubjectName, SubjectConfig> = Object.fromEntries(
  SUBJECT_LIST.map((s) => [s.name, s])
) as Record<SubjectName, SubjectConfig>;

export function getSubjectConfig(subject: SubjectName): SubjectConfig {
  return SUBJECT_MAP[subject];
}

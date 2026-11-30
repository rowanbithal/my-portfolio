export type Project = {
  title: string;
  /** Short "what kind of thing" cue for the home page card, e.g. "Full-stack · Web app". */
  kind: string;
  /** One-sentence blurb for the home page card (about 20 words at most). */
  summary: string;
  /** Full write-up, shown on /projects. */
  description: string;
  /** Most important first: the home page card shows the first three. */
  tech: string[];
  /** Link to the live site, if any. */
  live?: string;
  /** Link to the source repo. */
  repo?: string;
  /** Mark your strongest 3–5 to feature them on the home page. */
  featured?: boolean;
};

export const projects: Project[] = [
  {
    title: "Survive.io",
    kind: "Game · Reinforcement learning",
    summary:
      "Reinforcement-learning bots trained with recurrent PPO to survive in my from-scratch multiplayer .io game.",
    description:
      "Bots that learn to survive in my multiplayer .io game, trained with recurrent PPO from Stable-Baselines3 Contrib on PyTorch: each agent reads a 93-value observation, picks one of 30 discrete actions and carries an LSTM memory between steps. A Gymnasium environment drives eight headless game worlds inside the Node server over a local TCP socket, where each learning bot plays alongside scripted companions and earns a health-and-score reward plus a Random Network Distillation curiosity bonus that pushes it towards unfamiliar states. The game itself is a TypeScript monorepo with an authoritative Node.js and Socket.io server and a framework-free Canvas 2D client.",
    tech: [
      "Python",
      "PyTorch",
      "Stable-Baselines3",
      "Gymnasium",
      "TypeScript",
      "Node.js",
      "Socket.io",
      "Canvas 2D",
    ],
    live: "https://play.bithal.net",
    repo: "https://github.com/rowanbithal/io-game",
    featured: true,
  },
  {
    title: "MarketRoom",
    kind: "Full-stack · Mobile app",
    summary:
      "My dissertation app: portfolio tracking, personalised market news and discussion in one place, with AI daily summaries.",
    description:
      "A social-first financial platform that unifies portfolio tracking, personalised news, and asset-linked discussion. Spring Boot REST API backed by PostgreSQL, with live prices from Polygon.io, news from MarketAux, and OpenAI for article ranking and daily summaries. React Native frontend, JWT auth, and AWS S3 for media.",
    tech: ["React Native", "Spring Boot", "Java", "PostgreSQL", "OpenAI API", "Polygon.io", "AWS S3", "JWT"],
    live: "/projects/marketroom",
    featured: true,
  },
  {
    title: "Music Room Booking System",
    kind: "Full-stack · Web app",
    summary:
      "A room booking system my team built for Birmingham's Music Department, scoring 87% and deployed to Azure via CI/CD.",
    description:
      "Full-stack room booking system built for the University of Birmingham's Music Department, scoring 87% in the Team Project module. Features room booking, user statistics, and a CI/CD pipeline via GitHub Actions deploying to a self-hosted Ubuntu VM on Azure. Built in an agile team using vertical slicing and protected branching workflows across 30+ collaborative sessions.",
    tech: ["Java", "Spring Boot", "React", "PostgreSQL", "Docker", "GitHub Actions", "Azure"],
    live: "/projects/notespace",
    featured: false,
  },
  {
    title: "Firewall Configuration Manager",
    kind: "Systems · C",
    summary:
      "A concurrent socket server in C that manages firewall rules for many clients at once, leak-checked with Valgrind.",
    description:
      "A concurrent server program in C that manages firewall rules and handles multiple simultaneous client connections over sockets. Implemented concurrency mechanisms for responsiveness under load, validated with automated test scripts, and audited for memory leaks with Valgrind.",
    tech: ["C", "Networking", "Sockets", "Valgrind"],
    live: "/projects/firewall",
    featured: true,
  },
  {
    title: "House Price Prediction Model",
    kind: "Machine learning · Python",
    summary:
      "A Random Forest that predicts London house prices from real sales data, running entirely in your browser.",
    description:
      "Random Forest regression model trained on 3,500+ London property records to predict sale prices. Includes full data preprocessing — missing value imputation, feature scaling, one-hot encoding — with model performance tuned via cross-validation.",
    tech: ["Python", "Machine Learning", "Pandas", "scikit-learn"],
    live: "/projects/house-prices",
    featured: true,
  },
];

/** Games get a "Play the game" call to action instead of "Visit the site". */
export const isGame = (project: Project) => project.kind.startsWith("Game");

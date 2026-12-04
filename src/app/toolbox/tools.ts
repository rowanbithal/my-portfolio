import type { ToolCategory } from "@/components/skills-graph/types";

const D = "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons";
const SI = "https://cdn.simpleicons.org";

export const categories: ToolCategory[] = [
  {
    name: "Languages",
    tools: [
      { name: "Java", icon: `${D}/java/java-original.svg` },
      { name: "Python", icon: `${D}/python/python-original.svg` },
      { name: "TypeScript", icon: `${D}/typescript/typescript-original.svg` },
      { name: "JavaScript", icon: `${D}/javascript/javascript-original.svg` },
      { name: "C", icon: `${D}/c/c-original.svg` },
    ],
  },
  {
    name: "Frameworks & Libraries",
    tools: [
      { name: "Spring Boot", icon: `${D}/spring/spring-original.svg` },
      { name: "React", icon: `${D}/react/react-original.svg` },
      { name: "React Native", icon: `${D}/react/react-original.svg` },
    ],
  },
  {
    name: "Cloud & DevOps",
    tools: [
      { name: "Docker", icon: `${D}/docker/docker-original.svg` },
      { name: "Azure", icon: `${D}/azure/azure-original.svg` },
      { name: "GitHub Actions", icon: `${D}/github/github-original.svg`, invert: true },
    ],
  },
  {
    name: "Databases & Tools",
    tools: [
      { name: "PostgreSQL", icon: `${D}/postgresql/postgresql-original.svg` },
      { name: "Git", icon: `${D}/git/git-original.svg` },
    ],
  },
  {
    name: "Apps",
    tools: [
      // The Anthropic mark is near-black: invert it in dark mode, like Notion.
      { name: "Claude", icon: `${SI}/anthropic`, invert: true },
      { name: "Notion", icon: `${SI}/notion`, invert: true },
      { name: "Figma", icon: `${SI}/figma` },
      { name: "Arc", icon: `${SI}/arc` },
    ],
  },
];

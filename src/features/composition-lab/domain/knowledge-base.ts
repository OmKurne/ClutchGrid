import type { CuratedMapCompTemplate } from "./composition-lab.schemas";

export const curatedMapCompTemplates = [
  {
    map: "Ascent",
    playstyle: "Default Control",
    title: "Balanced Mid Control",
    recommendedAgents: ["Omen", "Sova", "KAY/O", "Killjoy", "Jett"],
    alternateAgents: ["Fade", "Cypher"],
    rationale:
      "Prioritizes stable information gathering, sentinel anchoring, and a clean entry option for structured defaults.",
    coverageNotes: [
      "Reliable smokes for both sites",
      "Mid clears stay readable with double info tools",
      "Sentinel anchor keeps post-plants calmer for amateur teams",
    ],
  },
  {
    map: "Ascent",
    playstyle: "Mid Round Picks",
    title: "Info Pressure Pick Comp",
    recommendedAgents: ["Omen", "Fade", "KAY/O", "Killjoy", "Raze"],
    alternateAgents: ["Sova", "Cypher"],
    rationale:
      "Leans into pick pressure and punish windows without losing the controller-sentinel backbone that keeps defaults stable.",
    coverageNotes: [
      "Fast punish potential after early info",
      "Enough stall to reset rounds after contact",
      "Cleaner follow-up for mid-round calling than a pure rush setup",
    ],
  },
  {
    map: "Bind",
    playstyle: "Fast Space",
    title: "Explosive Pocket Pressure",
    recommendedAgents: ["Brimstone", "Skye", "Raze", "Gekko", "Viper"],
    alternateAgents: ["Fade", "Harbor"],
    rationale:
      "Supports quick space taking through short lanes and lets a duo or trio rehearse layered execute utility without overcomplicating the map.",
    coverageNotes: [
      "Double controller protects site commits and post-plants",
      "Two initiators keep entry timing clear",
      "Best used when the team is comfortable playing without a traditional sentinel",
    ],
  },
  {
    map: "Bind",
    playstyle: "Retake Utility",
    title: "Anchor Then Collapse",
    recommendedAgents: ["Brimstone", "Skye", "Viper", "Cypher", "Raze"],
    alternateAgents: ["Gekko", "Killjoy"],
    rationale:
      "Keeps flank and anchor structure intact while still giving the team enough hit pressure to practice full executes on a simple map.",
    coverageNotes: [
      "Sentinel flank control settles long defaults",
      "Controllers still support both quick hits and retakes",
      "Raze gives the comp enough space-taking threat to avoid a passive feel",
    ],
  },
  {
    map: "Haven",
    playstyle: "Default Control",
    title: "Three-Site Stable Core",
    recommendedAgents: ["Omen", "Sova", "Breach", "Killjoy", "Jett"],
    alternateAgents: ["Cypher", "Fade"],
    rationale:
      "Balances the amount of information, entry pressure, and anchoring needed to keep three-site defaults understandable for amateur teams.",
    coverageNotes: [
      "Info tools help teams avoid blind rotations",
      "Enough stun and flash utility for site execs",
      "Sentinel anchor keeps side pressure from becoming chaotic",
    ],
  },
  {
    map: "Haven",
    playstyle: "Double Controller",
    title: "Pressure Reset Utility",
    recommendedAgents: ["Omen", "Viper", "Sova", "Breach", "Cypher"],
    alternateAgents: ["Jett", "Killjoy"],
    rationale:
      "Gives a coordinated stack more ways to slow the map down, reclaim space, and convert info into cleaner retakes or late executes.",
    coverageNotes: [
      "Double controller makes resets and late pivots safer",
      "Cypher protects the weakest lane while the team leans into utility",
      "Best when comms are strong enough to avoid overstacking one site",
    ],
  },
  {
    map: "Lotus",
    playstyle: "Fast Space",
    title: "Triple Threat Rotate Pressure",
    recommendedAgents: ["Omen", "Fade", "Raze", "Killjoy", "Viper"],
    alternateAgents: ["Breach", "Cypher"],
    rationale:
      "Supports rapid map control, layered utility, and safer fallback paths without relying on perfect execution.",
    coverageNotes: [
      "Double-controller flexibility helps on three lanes",
      "Explosive entry pressure keeps defenders guessing",
      "Useful for team practice blocks that want clear rotate cues",
    ],
  },
  {
    map: "Lotus",
    playstyle: "Double Controller",
    title: "Controlled Space Lock",
    recommendedAgents: ["Omen", "Viper", "Fade", "Killjoy", "Raze"],
    alternateAgents: ["Breach", "Cypher"],
    rationale:
      "Adds more safety to mid-round re-clears and post-plants while still keeping a single strong entry threat for site commitments.",
    coverageNotes: [
      "Controllers can split map control responsibilities",
      "Fade plus Killjoy makes lurk punishment easier to read",
      "Strong choice when the team wants calmer rounds without becoming passive",
    ],
  },
  {
    map: "Split",
    playstyle: "Double Controller",
    title: "Layered Site Crunch",
    recommendedAgents: ["Omen", "Viper", "Skye", "Cypher", "Raze"],
    alternateAgents: ["Breach", "Killjoy"],
    rationale:
      "Creates enough lane denial and close-range fight support to make Split hits feel structured instead of desperate.",
    coverageNotes: [
      "Double smokes and walls simplify tight choke points",
      "Skye or Breach keeps entry timing readable",
      "Cypher preserves flank clarity during slow defaults",
    ],
  },
  {
    map: "Split",
    playstyle: "Retake Utility",
    title: "Anchor Heavy Reset",
    recommendedAgents: ["Omen", "Skye", "Cypher", "Raze", "Killjoy"],
    alternateAgents: ["Viper", "Breach"],
    rationale:
      "Leans into strong anchoring and retake stability for teams that are still learning how to convert early map control into disciplined site finishes.",
    coverageNotes: [
      "Double sentinel look punishes loose lurks",
      "Raze keeps enough burst pressure to break stalls",
      "Useful for amateur teams that over-rotate and need calmer anchors",
    ],
  },
  {
    map: "Sunset",
    playstyle: "Mid Round Picks",
    title: "Mid Control Punish",
    recommendedAgents: ["Omen", "Fade", "Breach", "Cypher", "Raze"],
    alternateAgents: ["Sova", "Killjoy"],
    rationale:
      "Builds around mid pressure, punish windows, and clearer pick-to-hit transitions without requiring highly scripted utility.",
    coverageNotes: [
      "Cypher keeps lurk pressure honest",
      "Fade and Breach make mid control easier to convert",
      "Good for trios or full teams practicing coordinated space-taking",
    ],
  },
  {
    map: "Sunset",
    playstyle: "Default Control",
    title: "Slow Map Pressure Core",
    recommendedAgents: ["Omen", "Sova", "Killjoy", "Raze", "Breach"],
    alternateAgents: ["Cypher", "Fade"],
    rationale:
      "Trades a little explosiveness for clearer information flow and safer fallback options when mid control stalls out.",
    coverageNotes: [
      "Sova gives longer-range info for slower rounds",
      "Killjoy protects the team when defaults stretch wider",
      "Breach still gives enough site-hit utility to keep executes simple",
    ],
  },
] satisfies CuratedMapCompTemplate[];

/** Each mission has its own surface and its own set of Tripo models. The first one is the thumbnail. */
export const THEMES: Record<string, string> = {
  "phishing-street": "bg-[var(--mission-phishing)] text-ink border border-[#f5d5bd]",
  "identity-vault": "bg-[var(--mission-identity)] text-ink border border-[var(--violet-line)]",
  "network-control": "bg-night text-white border border-white/12 shadow-[var(--shadow-stage)]",
  "privacy-lab": "bg-[var(--mission-privacy)] text-ink border border-[#bfe8df]",
};

export const MISSION_ASSETS: Record<string, string[]> = {
  "phishing-street": ["phishing-mailbox", "phishing-billboard", "access-terminal"],
  "identity-vault": ["identity-vault", "auth-gateway", "security-lock"],
  "network-control": ["inspection-device", "server-rack", "incident-beacon"],
  "privacy-lab": ["privacy-scanner", "data-protection", "data-vault"],
};

/** Each mission has its own surface and its own set of Tripo models. The first one is the thumbnail. */
export const THEMES: Record<string, string> = {
  "phishing-street": "bg-[var(--mission-phishing)] text-ink", "identity-vault": "bg-[var(--nova-surface)] text-ink",
  "network-control": "bg-night text-white", "privacy-lab": "bg-[var(--mission-privacy)] text-ink",
};

export const MISSION_ASSETS: Record<string, string[]> = {
  "phishing-street": ["phishing-mailbox", "phishing-billboard", "access-terminal"],
  "identity-vault": ["identity-vault", "auth-gateway", "security-lock"],
  "network-control": ["inspection-device", "server-rack", "incident-beacon"],
  "privacy-lab": ["privacy-scanner", "data-protection", "data-vault"],
};

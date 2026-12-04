export type ContactIntake = {
  name: string;
  contact: string;
  message: string;
  ipHash?: string | null;
};

/** Log a verified contact message (Turnstile already passed). */
export async function createContactMessage(input: ContactIntake) {
  // Log to console for now (could be sent to external service, email, etc)
  console.log("[contact-message]", {
    name: input.name,
    contact: input.contact,
    message: input.message.substring(0, 100) + "...",
    ipHash: input.ipHash,
    timestamp: new Date().toISOString(),
  });
  
  return {
    success: true,
    timestamp: new Date().toISOString(),
  };
}

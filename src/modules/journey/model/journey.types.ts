export type JourneyMessage = {
  role: 'student' | 'agent';
  content: string;
  /** ISO time from the server; also the paging cursor. */
  createdAt: string;
  /** Counselling session ("buổi"), not the chat session of the socket. */
  sessionNo: number;
};

/** The API sends no message id; a student never has two messages of one role at the same instant. */
export function messageKey(message: JourneyMessage): string {
  return `${message.role}:${message.createdAt}`;
}

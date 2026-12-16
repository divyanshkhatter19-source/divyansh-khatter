/** Ends the current task, so input and painting can happen before the next piece of work. */
export const pause = () => new Promise<void>((resume) => setTimeout(resume, 0));

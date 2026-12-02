export interface ChatbotResponse {
  intent: string;
  reply: string;
}

export function recognizeIntent(message: string): ChatbotResponse {
  const text = message.toLowerCase();
  if (/submit|send for approval/.test(text)) {
    return { intent: "SUBMIT_TIMESHEET", reply: "I can submit a draft for today's date. Open Daily Timesheet and use Submit, or confirm the draft date in the entry page." };
  }
  if (/create|start|new timesheet/.test(text)) {
    return { intent: "CREATE_TIMESHEET", reply: "I can help start a timesheet. Choose a date and assigned project in Daily Timesheet, then add your tasks." };
  }
  if (/add|worked|hours|meeting/.test(text)) {
    const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/);
    const hourText = hours ? `${hours[1]} hours` : "the requested hours";
    return { intent: "ADD_TASK", reply: `I identified ${hourText}. Add the task in Daily Timesheet and select the appropriate project and task type.` };
  }
  if (/pending/.test(text)) {
    return { intent: "VIEW_PENDING", reply: "Open My Timesheets and filter by SUBMITTED to review pending approvals." };
  }
  if (/rejected/.test(text)) {
    return { intent: "VIEW_REJECTED", reply: "Open My Timesheets and filter by REJECTED. Rejected entries can be edited and resubmitted." };
  }
  if (/week|month|how many|total working|hours/.test(text)) {
    return { intent: "VIEW_HOURS", reply: "Your dashboard totals are calculated from stored timesheets. Open the Reports page for date and project filters." };
  }
  if (/timesheet|history|show/.test(text)) {
    return { intent: "VIEW_HISTORY", reply: "You can view all saved, submitted, approved, and rejected entries in My Timesheets." };
  }
  return {
    intent: "HELP",
    reply: "I can help with creating a timesheet, extracting task hours, viewing pending or rejected entries, checking hours, and submitting approved drafts. Try: \"I worked 3 hours on backend development.\"",
  };
}

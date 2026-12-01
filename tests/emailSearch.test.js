import test from 'node:test';
import assert from 'node:assert/strict';
import { emailsMatchingSenderContext, relevantEmailsForCommand, senderEmailsForCommand } from '../src/emailSearch.js';

const emails = [
  { id: 1, name: 'Jordan Lee', email: 'jordan.lee@meridianlabs.com', subject: 'Your interview with Meridian Labs', preview: 'A final conversation with the product team.', body: 'Are you available next Friday?' },
  { id: 2, name: 'Jordan Lee', email: 'jordan.lee@meridianlabs.com', subject: 'Interview schedule and next steps', preview: 'The team confirmed your interview schedule.', body: 'We look forward to speaking with you.' },
  { id: 3, name: 'Mom', email: 'linda.morgan@email.com', subject: 'Sunday dinner', preview: 'Bring a friend if you would like.', body: 'See you Sunday.' },
  { id: 4, name: 'Jordan Lee', email: 'jordan.lee@meridianlabs.com', subject: 'Project budget notes', preview: 'A few numbers for the launch budget.', body: 'Here is the budget breakdown.' },
];

test('resolves possessive sender references to all matching messages', () => {
  assert.deepEqual(senderEmailsForCommand("Summarize Jordan Lee's email.", emails).map(email => email.id), [1, 2, 4]);
  assert.deepEqual(emailsMatchingSenderContext("Find Jordan Lee's interview email.", senderEmailsForCommand("Find Jordan Lee's interview email.", emails)).map(email => email.id).sort(), [1, 2]);
});

test('resolves sender phrases and sender email addresses without hardcoded names', () => {
  assert.deepEqual(senderEmailsForCommand('Summarize the email from Jordan Lee.', emails).map(email => email.id), [1, 2, 4]);
  assert.deepEqual(senderEmailsForCommand('Read jordan.lee@meridianlabs.com latest email.', emails).map(email => email.id), [1, 2, 4]);
});

test('searches subject terms and excludes incidental email-address matches', () => {
  assert.deepEqual(relevantEmailsForCommand('Find my interview email.', emails).map(email => email.id).sort(), [1, 2]);
  assert.deepEqual(relevantEmailsForCommand('Find my interview invitation', emails).map(email => email.id).sort(), [1, 2]);
});

test('ranks exact subject matches ahead of incidental body mentions', () => {
  const results = relevantEmailsForCommand('Find interview schedule email.', emails);
  assert.equal(results[0].id, 2);
});

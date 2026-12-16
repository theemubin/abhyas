# Data safety answers

Practice without an account collects nothing; progress stays on the device.

When a learner joins a teacher's group, or a teacher creates one, the app uses Google sign-in:

| Data type | Collected | Shared | Purpose | Optional |
|---|---|---|---|---|
| Name | Yes | No (seen only by the group's teacher) | App functionality | Yes, only for groups |
| Email address | Yes | No (seen only by the group's teacher) | Account management, app functionality | Yes, only for groups |
| App interactions (questions answered, correct or not, time taken) | Yes | No (seen only by the group's teacher) | App functionality | Yes, only for groups |

- Data is encrypted in transit: Yes (HTTPS, Firebase).
- Users can ask for deletion: Yes. Leaving a group removes membership; email the contact on the privacy page to delete attempts.
- No ads, no advertising ID, no analytics SDK.
- Codeforces handles and LeetCode usernames are looked up once and not stored anywhere except the learner's device.

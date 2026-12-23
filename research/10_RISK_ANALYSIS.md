# 10 Risk Analysis (Not Legal or Tax Advice)

| Risk | Level | Evidence Status |
|---|---|---|
| Automated bidding/applications (Upwork/Freelancer/Fiverr ToS) | **HIGH** | ToS not obtained (403/not checked) → UNVERIFIED; prohibit by default |
| Platform scraping (Upwork 403 as an anti-scraping indicator in the original research) | HIGH | Upwork 403 VERIFIED (observation); ToS UNVERIFIED |
| Account automation/CAPTCHA | HIGH | Do not bypass |
| GitHub bounty payments (Opire claims do not pay automatically) | HIGH | Opire docs (A) |
| Decline of Algora/Gitcoin/Bountysource platforms | HIGH | 04/03; Algora closure UNKNOWN |
| Bounty label differs from actual payment (glances#3485 labeled $1k, actual $1) | HIGH | External comment (C), one case |
| Taiwan payment collection (independent Stripe Taiwan account) | MEDIUM | UNVERIFIED; Polar/Contra officially list Taiwan |
| Taiwan tax: services performed in Taiwan may be Taiwan-source income; the NT$1 million foreign-income threshold may not apply | MEDIUM–HIGH | Income Tax Act §8(3) (A); income category UNKNOWN → consult an accountant |
| Employer moonlighting/conflict of interest/NDA (user's employment contract) | **UNKNOWN → MUST CHECK** | Contract not reviewed |
| Client confidentiality and AI tools (organizational policy prohibits uploading confidential/personal data) | HIGH | WebComm organizational policy: do not enter customer data; confirm before feeding case data to AI |
| Open-source licensing/copyright | LOW–MEDIUM | Case by case |
| AI spam reputation (maintainer objections) | MEDIUM | onyx#2281 phenomenon |
| Cryptocurrency payment accounting (USDC) | MEDIUM | UNKNOWN |

**Resolve first:** (1) employer moonlighting policy; (2) tax classification and whether receipts are required; (3) organizational AI usage policy and client data restrictions.

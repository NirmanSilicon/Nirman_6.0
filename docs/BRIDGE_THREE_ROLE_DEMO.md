# Three role invoice finance demo

The Business space has a connected, server enforced demonstration for three separate accounts:

1. **Buyer:** sign up, enter the Business space, and choose the Buyer role. Share the account email with the MSME demonstrator.
2. **MSME:** sign up with a different account, choose the MSME role, and list an invoice addressed to that buyer email. The listing starts in `awaiting_buyer` and is invisible to investors.
3. **Buyer:** sign in, review the invoice reference, amount and due date, then confirm or decline. Confirmation changes the invoice to `buyer_confirmed`; only then does it appear in the investor workspace.
4. **Investor:** sign up with a third account, choose Investor, and allocate virtual funds to a fraction of the confirmed invoice. The simulated advance is credited to the MSME wallet. Available units decrease atomically.
5. **Buyer:** simulate payment of the full invoice face value. Investors receive a virtual payout proportional to the units they funded; the remaining face value is credited to the MSME. Settlement can happen once and requires at least one allocation.

Each invoice has 1,000 units, so one unit is 0.1% of its face value. The unit advance price applies the MSME's discount to the face value. Payouts use the undiscounted face value, with any integer-paise rounding remainder assigned to the MSME. No return is guaranteed outside this deterministic demonstration.

Roles are bound to accounts and cannot be switched. The API checks the role, designated buyer account, invoice status, version and available units on every action. A declined or unconfirmed invoice cannot receive an allocation. Duplicate investment requests are idempotent. The existing private sandbox examples remain at `/business-sandbox` and are separate from this connected flow.

**Boundary:** All wallet balances, advances and buyer payments are virtual. Email ownership, invoice authenticity, buyer identity, legal assignment, investor eligibility, real funds and banking settlement are not verified or connected. The workflow demonstrates coordination and accounting; it is not a live financing service.

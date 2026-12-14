# ENG-943 preprod — SMT UI login blocker (2026-12-10)

## What happened

Tried OTP login on `https://preprod-shop.travelvip.ai` with mobile `7219784663` / OTP `4343`.

1. `GET /api/sendOtp` → HTTP 200 `{"status":0,"message":"Success"}`  
   **No `otpId` / `msgId` in response.**
2. Shop then calls `GET /api/verifyOtp?...&otpId=undefined&msgId=undefined&otp=4343`
3. Verify returns: `{"status":200,"reason":"Record not exist with otpid","result":"error"}`

## Compare

| Env | `sendOtp` body |
|-----|----------------|
| **prod** `api.travelvip.ai` | `Success` + **`otpId`** + **`msgId`** |
| **preprod** `preprod-api.travelvip.ai` | `Success` only — **missing ids** |
| **canary** `canary-api.travelvip.ai` | same as preprod — missing ids |

## Impact

Cannot complete logged-in UI flows on preprod-shop (booking page that requires Login) until `sendOtp` returns `otpId` + `msgId` like prod.

## Ask for Shubham

Preprod (and canary) `sendOtp` must return `otpId` and `msgId` the same way prod does, or shop verify cannot succeed.

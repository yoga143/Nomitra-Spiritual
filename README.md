# Nomitra Spiritual website

## 1. Upload the files
Copy everything in this folder into your website's GitHub repository. Replace the old `index.html`. Keep your old `manifest.json`, `icon-192.png` and `images` folder.

The four policy pages (`privacy.html`, `terms.html`, `refund.html`, `shipping.html`) must be in the same place as `index.html`.

## 2. Turn on Razorpay
1. In the Razorpay Dashboard, open Account & Settings > API Keys and make a new test key.
2. On vercel.com, sign in with GitHub and import this repository.
3. In Vercel, open Settings > Environment Variables and add:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
4. Deploy again. Copy your Vercel link.
5. In `index.html`, find `razorpay:{api:''}` and type your link with `/api` at the end:
   `razorpay:{api:'https://your-project.vercel.app/api'}`

Until you do step 5, the Razorpay button stays hidden and the website works as before.
Never put the key secret in `index.html` or on GitHub.

## 3. Test
Open the website, add a pack that has a price, choose "Pay online now" and pay with a test card from the Razorpay documentation. No real money moves with a test key. The payment must appear in the Razorpay Dashboard in Test Mode.

## 4. Go live
- Razorpay must approve your website first.
- In the Dashboard, set payment capture to automatic.
- Put the live key ID and secret in Vercel and deploy again.
- Check each payment in the Razorpay Dashboard before you send a pack. A WhatsApp message alone is not proof.

## 5. Things to edit in index.html
| Find | Change |
|---|---|
| `email:''` | Your shop email |
| `'daily10':0` and the other new packs | Your prices |
| `director:{` | Name, role, photo and profile |
| `BASE_QTY` | Grams in each pack |
| `gst:''` | GSTIN, when you have it |

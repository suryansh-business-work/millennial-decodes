Momo wants a kite. It costs two hundred and fifty rupees, the wind is perfect, and Auntie Fold has the best kites in the village. Momo holds up a phone, scans the code, types a PIN. The little speaker on the cart shouts "paid!" and the kite is in the air.

Everybody is happy. And not a single rupee has moved from Momo's bank to Auntie's.

That sounds like a trick, or like something that ought to be fixed. It is neither. It is how UPI has worked for every cup of tea you ever paid for with a QR code. The reel shows it with two paper banks on two sides of a river. Here I want to take a bit longer, because the interesting part is not that the money comes later. It is why a bank would agree to that at all.

![Momo the paper crane buys a kite, and the speaker on the cart says 250 rupees paid](images/kite-sold.jpg "The speaker says paid. What does it actually know?")

## What you send is a message, not money

We say "I'll send you the money", and the apps draw a nice little arrow from one person to another. So in our heads something travels.

What travels is a request. When Momo confirms, the phone doesn't pack two hundred and fifty rupees. It says something like this: *the owner of this account would like to pay 250 to the UPI ID auntie@kites, and here is the encrypted PIN to prove it.*

The QR code on the cart is even less exciting than it looks. It mostly holds that UPI ID, which is a name and not an account number. The app itself can't look into your account, and it can't read your PIN either. It passes the request on.

![A bridge over the river between the two banks, with a sign that says zero rupees crossed](images/empty-bridge.jpg "Momo's bank on the left, Auntie's bank on the right. The bridge is empty.")

## The post office in the middle

India has hundreds of banks on UPI. If each of them had to talk to every other one directly, you would need a private line for every pair. With 600 banks that is about 180,000 lines. Nobody wants to look after that.

So there is one place in the middle that everybody talks to: NPCI. In the reel it is a post office, and I still think that is the best picture for it. It takes the request, looks up which bank stands behind auntie@kites, and passes messages between the two sides.

![The NPCI post office with a blue bird holding an envelope](images/post-office.jpg "One post office, so that no bank needs a line to every other bank.")

And it is a busy post office. In November 2026 UPI handled 24.72 billion payments, [about 824 million a day](https://entrackr.com/news/upi-daily-average-transaction-volume-rises-to-824-mn-despite-monthly-decline-in-november-12855325). Keep that number in your head for the next part.

## Two books, two lines

Now the message does its round. It goes a bit like this:

| Step | Who | What happens |
| --- | --- | --- |
| 1 | Momo's bank | Checks the PIN and the balance |
| 2 | Momo's bank | Writes one line in its own book: minus 250 |
| 3 | Auntie's bank | Writes one line in its own book: plus 250 |
| 4 | NPCI | Tells both sides that it worked |
| 5 | The speaker | Shouts "paid!" |

Look at steps 2 and 3 again. Each bank changed its *own* book. Momo's bank took something off a number it keeps. Auntie's bank added something to a number it keeps. The two banks have not given each other anything.

![The book of Auntie's bank shows plus 250](images/two-books.jpg "One line in the book. Auntie can spend it right away.")

For Momo and Auntie this is as real as it gets. Momo's balance is lower, and Auntie can use the 250 rupees a minute later to buy paper and string. But between the banks there is now a small open bill. Auntie's bank has handed out money that it has not received.

![Auntie's bank has written plus 250, but the box next to it says received zero](images/nothing-received.jpg "Plus 250 in the book, nothing in the box.")

Why would any bank do that?

## Because somebody keeps the list

You do this too, by the way. Four friends share a flat. One pays for the groceries, another one for the electricity, a third for the pizza. Nobody runs to the cash machine after every purchase. There is a note on the fridge, and on Sunday you sort it out.

It works for two reasons. Everybody trusts the note, and everybody knows Sunday will come.

NPCI keeps the note. For every payment it writes down which bank owes which. And Sunday comes several times a day.

In our village, people on both sides of the river keep buying all day long. By sunset the people on Momo's side have paid 1,000 rupees to the other side, and the people on Auntie's side have paid 700 back. The simple-minded solution would be two bags crossing the bridge in opposite directions, one with 1,000 and one with 700. You can see how silly that is as soon as you draw it.

![NPCI's list: this side owes 1000, that side owes 700](images/npci-list.jpg "The note on the fridge, for banks.")

Take one from the other, and a single bag with 300 is enough.

![One bag with 300 rupees crosses the bridge, under the sum 1000 minus 700 is 300](images/one-bag.jpg "A thousand minus seven hundred. One trip instead of two.")

This is called *net settlement*. "Net", because only the difference moves. The full name is *deferred net settlement*, and "deferred" just means later.

The bag is not a bag, of course. Banks hold accounts at the Reserve Bank of India, and the difference is moved there. The reel has one sunset, but in real life it doesn't wait for the evening. When NPCI changed the rules in late 2025, [the press described ten settlement rounds a day](https://www.businesstoday.in/personal-finance/news/story/upi-users-on-alert-settlement-rules-to-change-from-november-3-heres-what-can-be-expected-495471-2025-09-24) for normal payments, with separate rounds for disputed ones.

## What this buys us

Think back to the 824 million payments a day. Moving real money between two banks for each of them would mean 824 million transfers at the central bank. With netting, every bank ends up with one number per round: you pay this much, or you get this much. Millions of payments shrink into a short list.

There is a second gain, and it is the one you feel. The fast part, the messages and the two lines in the books, is separate from the slow and careful part, the money between banks. The slow part can take its time, and Momo still gets the kite in two seconds.

If you build software, you know this move. A shop says "order placed" and packs the box later. A chat app shows your message at once and delivers it in the background. We saw the same thing at the toll gate, where [the barrier opens before you have paid](/blog/why-fastag-gate-opens-before-you-pay). Answer quickly, settle afterwards, and keep a very good list.

It has a price too. Between two rounds, banks owe each other real money. If one of them could not pay at the end of a round, that would be a serious problem and not a rounding error. So this design only works inside a system with strict rules about who may take part. A note on the fridge is fine for flatmates. You wouldn't do it with strangers.

## Now the scary part: the message gets lost

Momo's bank has written minus 250. The message flies on towards Auntie's bank, and somewhere over the river it is gone. A server restarts, a line drops, it doesn't matter.

Now one book says minus 250 and the other one says nothing. Momo's balance is lower, Auntie's speaker is silent, and Momo gets that horrible feeling we all know.

![Momo's bank shows minus 250, and the book of Auntie's bank has a question mark](images/lost-message.jpg "Minus on one side, a question mark on the other.")

The money has not vanished. Nothing ever crossed the bridge, remember? What you have is two books that don't agree. And books that don't agree can be found, because there is a third one: NPCI's list.

So the banks compare. Line by line, they match their own books with the list. A minus that has no plus sticks out, and it gets reversed. The word for this is *reconciliation*, and it is one of those dull words that hold the world together.

![The two books are matched with NPCI's list, and the minus without a plus is found](images/matching.jpg "Three books, and one line that doesn't fit.")

There are deadlines for it. An [RBI circular from 2019](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=11693&Mode=0) says what has to happen when a UPI payment leaves your account and doesn't arrive:

- **You paid a person, and they didn't get it:** it has to be reversed by the day after the payment at the latest.
- **You paid a shop, and the shop got no confirmation:** the limit is five days after the payment.
- **It takes longer than that:** you are owed 100 rupees for each day of delay, and you should not have to ask for it.

## So what do you do when it says "pending"?

The one thing you should not do is pay again straight away. "Pending" does not mean no. It means *I don't know yet*. If you pay a second time and the first one goes through after all, you have bought two kites.

![A phone shows 250 rupees pending and a button that says check status](images/pending.jpg "Pending means: I don't know yet.")

What helps, in this order:

1. Open the payment in your app and check its status. Often it has sorted itself out in the meantime.
2. Ask the seller to check their own app, and not only the speaker. The speaker needs a connection too.
3. If the money left your account and nobody got it, note the transaction number and wait for the reversal.
4. If the deadline has passed, complain in the app or at your bank, with that number.

And if you sell something: a green tick on somebody else's phone is just a picture. Look at your own app.

## The speaker never lied

I like the last line of the reel: the speaker didn't lie, it read out a promise. Momo's bank has promised to pay, NPCI has written it down, and the rules say when the promise is kept.

A lot of money is like that when you look closely. It is not a pile of coins that moves around. It is a number of books that agree with each other, and a few people whose whole job is to check that they still do.

Has a payment of yours ever got stuck in the middle? Tell me in the comments how long it took to come back. I'm collecting those.

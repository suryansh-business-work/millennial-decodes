A pigeon is being held upside down in the rain. The charge: he has eaten 240 rupees.

![Mina, a mouse in a yellow raincoat, holds Percy the pigeon upside down and asks: where is it?!](images/accused.jpg "The investigation is going well.")

Mina wanted to buy an umbrella. She paid by phone, and the phone said *failed*. Fair enough, that happens. But her balance is 240 rupees lower, the shop says nothing has arrived, and it's still raining.

![The phone shows: failed, minus 240 rupees](images/failed.jpg "Failed. Except for the part where it worked.")

If you use UPI, you probably know the feeling. So where is the money? Mina checks the pigeon's bag. One sock, one fish, no money.

![On the ground a sock and some letters, but no money](images/sock-and-fish.jpg "Evidence item one: a sock.")

She won't find it there. She never could have.

## Percy doesn't carry money

Percy only carries messages. That's true of the real system as well. The payment app doesn't hold your money, and neither does the network in the middle, which is called NPCI.

![Percy in his postman's cap, with a crossed-out coin beside him](images/percy.jpg "Falsely accused, and rather damp.")

A payment is mostly two messages, one after the other. First Percy flies to Mina's bank and says: take out 240. The bank does it. That's the moment when you get the text message.

![Percy at Mina's bank, and the balance goes down by 240](images/take-out.jpg "Step one: done, and written down.")

Then he sets off to the shop's bank to say: add 240. If all goes well, the answer comes back, everybody is happy, and it takes a few seconds. We've told that story before, in [the payment where no money moved](/blog/upi-paid-but-no-money-moved).

Today there's a storm.

![Percy flies into a dark cloud with the letter: add 240](images/storm.jpg "He was last seen here.")

## Nobody knows

No answer. No pigeon. Just a feather.

![Mina's bank waits, with a question mark, and a feather floats down](images/no-answer.jpg "That isn't a reply.")

What do you do now? You can't wait for ever. There's a queue at the shop. So every system like this has a clock, and when the time is up, the waiting stops. That's a *timeout*.

![Everybody stares at a large clock](images/clock.jpg "The longest seconds in retail.")

And here's the most important sentence in this article. **A timeout doesn't mean no. It means nobody knows.**

![The word no on the clock is crossed out](images/not-a-no.jpg "Not no. Just nothing.")

If the shop's bank had said "no, this account doesn't exist", that would be simple. Your bank puts the money back and it's over. But silence isn't a no. Silence is just silence, and the app has to squeeze it into one word on a small screen. Some write *pending*, some write *failed*. The second one sounds much more certain than it is.

## Two possible endings

Let's rewind and look at what could have happened behind the cloud. There are two possibilities.

**Ending one:** the storm swallows the letter on the way there. The shop's bank never hears about it. The shop has nothing.

![The clerk at the shop's bank, a frog, sits at the window and has received nothing](images/letter-lost.jpg "The frog has heard nothing. Nice evening so far.")

**Ending two:** the letter arrives. The shop gets its 240 rupees. Only the *answer* gets lost on the way back.

![In ending two the shop's bank is happy with plus 240, and only the reply is lost](images/answer-lost.jpg "The frog is happy. Nobody knows that the frog is happy.")

And now stand on Mina's roof and look across. What do you see in the first case? A cloud, and no pigeon. And in the second case? A cloud, and no pigeon.

![From Mina's roof you can only see clouds](images/same-view.jpg "Both endings, seen from here.")

It looks exactly the same. That isn't sloppy programming, and no better app can fix it. Could Percy bring a confirmation of the confirmation? Sure, but that one can get lost as well, and then somebody else is standing there not knowing. It never ends. Computer scientists have a name for it, the *Two Generals Problem*, and it's been shown that there's no way around it as long as messages can disappear.

You know it from daily life. You write "I'll be there at six" and get no reply. Did the other person not read it, or did they read it and not answer? You can't tell. You can only ask again.

## So, just pay again?

The button is right there, and it's big and green.

![The app offers a green button: pay again](images/pay-again.jpg "Very tempting. Very green.")

If it was ending one, that would be fine. If it was ending two, Mina has now bought one umbrella and paid for two.

The trouble is that "pay again" is a *new* payment, with a new number. The system can't know that you mean the same umbrella. For all it knows, you've got a friend who's getting wet too.

Inside, by the way, computers may ask again without any danger, because they use the *same* number: "what happened to number 7103?" can be asked ten times, and nobody pays ten times. It's one of the most useful tricks in software, and it has an ugly name: *idempotency*. Your thumb on the green button doesn't have it.

## Banks don't guess, they compare

Then how does it get sorted out? In a very old-fashioned way. The banks put their lists next to each other.

![Two lists side by side: money out at Mina's bank, money in at the shop's bank](images/lists.jpg "The most exciting evening of the week.")

Number 7101: 90 out here, 90 in there. Tick. Number 7102: 55 out, 55 in. Tick. Number 7103: 240 out, and over there?

![In the list of the shop's bank there is an empty line](images/empty-line.jpg "Found it. Or rather, didn't.")

An empty line. Now everybody knows it was ending one. This comparing is called *reconciliation*, and it's the reason why the money can't simply vanish in the rain. Each side has written down what it did. Two lists that don't match can be found.

Nobody has to notice it for this to happen. It's done for every payment, several times a day, the good ones and the bad ones. Mina's umbrella is one line among millions, and it stands out only because its partner is missing.

So Mina's bank puts the 240 back into her account. That's a *reversal*.

![Reversal: the money goes back, and Mina is happy](images/reversal.jpg "Put it back. Two of the nicest words in banking. Well, three.")

If the shop's list had shown plus 240, it would have been ending two. Then nothing goes back, because the payment was good. It was only the news that got lost.

## How long may it take?

For this there are rules from the Reserve Bank of India, and they're surprisingly friendly. They date from [2019](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=11693), and on 24 December 2026 they were put into [a new document](https://images.assettype.com/banco-news/2026-12-25/xtehthl8/Reserve_Bank_of_India__Digital_Payments___Customer_Protection__Directions__2026.pdf) that replaces the old one. The UPI part has the same limits as before:

| You paid | The money must be back within | After that |
|---|---|---|
| A shop, and it got no confirmation | 5 days after the payment | ₹100 per day of delay |
| A person, and it never reached them | 1 day after the payment | ₹100 per day of delay |

Those are calendar days, and the day of the payment itself doesn't count. They're also the outer limit. Often it's much quicker.

![A calendar: five days, and from day six on 100 rupees for each day](images/late-days.jpg "From day six the bucket fills up.")

And the best part: according to the rules the bank has to pay this compensation by itself, *without waiting for a complaint*. In practice it doesn't hurt to have a look at your statement. If the deadline has passed and nothing has happened, report it in the app and to your bank. If that doesn't help, there's the RBI ombudsman.

## What to do in the rain

So the next time your phone says *failed* and your balance says otherwise:

- **Don't pay again straight away.** Not with the green button and not with another app.
- **Ask the shop whether it arrived.** They have the other list. It's the one question that tells the two endings apart.
- **Look at the status again** after a few minutes. Many of these cases sort themselves out quickly.
- **Take a screenshot** with the reference number. UPI payments have a 12-digit one, and everybody you talk to will want it.
- **If you're in a hurry**, pay another way only once the shop says that nothing has come. Then your first payment should come back by itself.
- **Don't look for help numbers in a search engine.** People who wait for exactly this moment put false ones there. Use the help section in your app or the number on your card. Nobody needs your PIN to give you money back.

Mina asks. The shop says: nope, nothing here. She pays again, and this time she knows that it's right.

![Mina gets her umbrella, the sun comes out, and Percy has a sock on his head](images/umbrella.jpg "The sock has found its purpose.")

And the rain stops, of course. It always does once you've bought the umbrella.

If you like the question of what a system should do when it doesn't get an answer, have a look at [the toll gate that opens before you've paid](/blog/why-fastag-gate-opens-before-you-pay). It solves the same problem with a lot more optimism.

Do you know somebody who always taps twice? Send this to them. And tell us in the comments: what was the longest you've ever waited for a failed payment to come back?

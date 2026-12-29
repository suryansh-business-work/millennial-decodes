Two owls live on two mountains, with a single wire between them. This morning a thief cut it.

Magpie, the thief, wears a purple cap and collects shiny things. She has her eye on something very shiny indeed: the six-digit codes that the owls use to open their doors.

![Magpie holds a pair of cutters under the wire between two mountains while an owl watches](images/cut-wire.jpg "Snip. No more messages between the mountains.")

Now there's no signal at all. And yet, a moment later, both owls hold up a code, and it's **the same one**.

![The green owl Tilda and the white owl Otto on two mountains with a sign that says No signal](images/no-signal.jpg "No wire, no signal, and still in agreement.")

So what did Magpie steal? She opens her bag to check. Nothing. That wire was empty all along.

![Magpie looks into a sack in front of the two owls](images/empty-bag.jpg "Stealing a message is hard when nobody sends one.")

You have this trick in your pocket. Open an authenticator app in flight mode, and it still shows a new code every thirty seconds. The website knows the right answer too, though the two never spoke. How?

## The day they met

Let's name our owls. **Tilda** is the app on your phone. **Otto** is the website you log in to.

They did meet, once. It was the day you turned on two-step login, when the website showed you a QR code and you scanned it with the app.

![Tilda and Otto stand on both sides of a QR code with the label Setup QR](images/setup-qr.jpg "The only meeting they ever needed.")

That QR code held a **secret**, a long random key. Tilda kept one copy and Otto kept the other. After that day, it's never sent again.

![Both owls hold a pink gear, and the QR code is stamped with Sent once](images/sent-once.jpg "Two copies of one secret. From here on, nobody has to send anything.")

This is the whole reason why Magpie's wire was empty. If you want to know how a square full of dots can hold a key in the first place, we took one apart in [why a torn QR code still scans](/blog/how-qr-codes-work-when-damaged).

## A secret that never changes needs a clock

There's a problem, though. If the secret stays the same, the code would stay the same too. Magpie would only have to see it once.

So the owls mix in something that changes all the time, and that both can see without asking each other. **The time.**

Computers have a simple habit for this. They count the seconds since the first of January 1970. In January 2027 that counter passes **1.8 billion**.

![Tilda sits on a sign that reads seconds since 1970, with a number below a large clock](images/seconds.jpg "Every computer in the world can count along.")

But a code that changes every second would be useless. You couldn't type that fast. So the owls divide the number by thirty and throw away the rest:

1,800,000,000 ÷ 30 = **60,000,000**

A second later the counter has moved on, but the result after dividing is still 60,000,000. It stays like that for thirty seconds, and then it jumps to 60,000,001.

![The seconds have moved to 1,800,000,013, and the time step below still shows 60,000,000](images/time-step.jpg "Thirteen seconds later, and the lower number hasn't moved.")

That's the little circle that runs down in your app. It's just the time left until the next jump.

## Into the machine

Now each owl has two things, the secret and the time step. Both go into a machine called a **hash**.

![A brass machine prints a long row of letters and digits while Magpie looks on](images/scramble.jpg "In goes the secret and the time. Out comes a scramble.")

A hash turns anything into a long scramble of letters and digits. It has two useful habits. If you change the input by the tiniest bit, the whole result looks different. And nobody can run it backwards. Even if Magpie sees the result, she can't get back to the secret.

But you don't want to type forty letters. So a fixed rule picks eight of them, turns them into a number and keeps the **last six digits**.

![Eight characters of the scramble are marked, and the display shows 1686 482915](images/six-digits.jpg "The marked part becomes a long number. Only the end of it is used.")

The picture shows a true calculation, by the way. The marked piece, e485afe3, really does give 1686482915 with the official rule, and the last six digits are 482915.

We ran the same recipe with the practice key that's printed in the [public standard](https://www.rfc-editor.org/rfc/rfc6238.html):

| Seconds since 1970 | Time step | Code |
|---|---|---|
| 1,800,000,000 | 60,000,000 | 768147 |
| 1,800,000,029 | 60,000,000 | 768147 |
| 1,800,000,030 | 60,000,001 | 050219 |

For twenty-nine seconds nothing happens. One second later, the code is a complete stranger.

## Same secret, same clock, same code

So Tilda does her sum on one mountain, and Otto does his on the other. They have the same secret and the same time. They must get the same result.

![Two towers side by side with the labels Same clock and Same secret](images/same-same.jpg "Two machines, the same two ingredients.")

When you log in, you type Tilda's code into the website. Otto compares it with his own. If they match, you must be the one with the phone.

![The code 482 915 that was typed matches the website's own code, with green ticks](images/compare.jpg "Nobody sent Otto the answer. He worked it out himself.")

The method is called **TOTP**, which stands for time-based one-time password. It's an open standard. That's why you can use nearly any authenticator app with nearly any website.

## Magpie tries the direct way

Magpie isn't giving up. She grabs a code from under Tilda's beak and flies off to Otto's door.

![Magpie flies above the code 482 915 while Tilda watches from below](images/grab.jpg "Got one! And it's shiny.")

It's a long flight. By the time she lands, a minute has passed, and the code is dead.

![Magpie arrives at the door with the code, but the small timer next to it has nearly run out](images/too-late.jpg "The door is right there. The time isn't.")

A code that has already been used is no good either. The standard says that a website must not accept the same one a second time.

## When your own code fails

Sometimes the code is wrong and there's no thief at all. Then look at your phone's clock.

A few seconds don't matter. Many websites also accept the code from the step before, because people type slowly. The standard recommends allowing [one extra step at most](https://www.rfc-editor.org/rfc/rfc6238.html) for that.

![The phone's clock and the website's clock are 8 seconds apart, with a green tick](images/seconds-off.jpg "Eight seconds apart. That's fine.")

But if your phone is wrong by several minutes, Tilda is working with a different number from Otto. Her code is calculated perfectly, and it's still wrong.

![The phone's clock and the website's clock are 6 minutes apart, with a red cross](images/minutes-off.jpg "Six minutes apart. Now they live in different time steps.")

The fix takes ten seconds: let your phone set its time automatically.

## Two tricks that do work

So is it perfect? No. Two of Magpie's ideas are really dangerous.

**The first is a photo of the setup QR.** The secret is inside that picture. Whoever has it can make every code you'll ever have, at any time and from anywhere.

![Magpie takes a photo of the setup QR code](images/photo.jpg "One photo, and she has a Tilda of her own.")

So don't take a screenshot of it, and don't send it to yourself in a chat. If the website offers backup codes, write those down and keep them somewhere safe.

![A setup QR code is marked with a red cross](images/no-screenshot.jpg "That screenshot in your gallery is a copy of the key.")

**The second is a fake door.** Magpie builds a page that looks just like the real one. You type your code, and she carries it straight to the real door while it's still fresh. She doesn't need the secret. She only needs to be quick.

![Tilda enters a code at a fake door with a slightly different name while the real door stands next to it](images/fake-door.jpg "Look closely at the two signs. One of them begins with a zero.")

This is the weak spot of every code that you type by hand. The American standards office NIST says plainly that such codes [don't count as safe against fake pages](https://pages.nist.gov/800-63-4/sp800-63b.html), because the code doesn't know which site you typed it into. Passkeys are better here, since they only work on the real address.

Until you have those, check the address first and type the code second.

![A magnifying glass shows the name above the fake door](images/address.jpg "The door is a perfect copy. The address can't be.")

## Still better than SMS

You may ask if it's worth the trouble when a code can come by text message. It is.

![Magpie sits next to a wire that carries an SMS with the code 731 204](images/sms.jpg "An SMS has to travel. The app code never does.")

| | Code by SMS | Code from the app |
|---|---|---|
| Travels over the network | Yes | No |
| Works without signal | No | Yes |
| Stolen with your phone number | Yes | No |
| Stolen by a fake page | Yes | Yes |
| New phone | Same number, same codes | You have to move the app first |

The third row is the important one. If a cheat talks your phone company into giving them your number, they get your texts too. The app doesn't care who has your number.

## Before you get a new phone

This is where most people get caught. The secret lives in the app, not in your phone number. If you wipe the old phone first, Tilda is gone, and the website has no way to call her back. So do it in this order:

1. Set up the authenticator app on the new phone and move your accounts over. Most apps have an export or a backup for this.
2. Log in to one or two websites with a code from the new phone, to be sure.
3. Only then wipe the old one.

If it's already too late, use your backup codes. If you never saved any, today is a good day to do it.

And Magpie? She goes home and adds her newest code to the nest. It's a beautiful collection.

![Magpie sits proudly on a nest full of codes](images/nest.jpg "Years of work, all of it shiny.")

There's just one thing wrong with it.

![The codes in the nest are stamped with Expired, and both owls stand next to it](images/expired.jpg "Every single one. Expired.")

Are you still getting your codes by SMS? Tell us why. There may be a good reason, and we'd like to hear it.

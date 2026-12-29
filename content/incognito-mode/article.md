Fennec has thought of everything. He used a private window. He closed it. Then he took a broom and swept every footprint in front of his door, and he looks extremely pleased with himself.

![Fennec with a broom next to a laptop with a private window, saying: nobody saw me](images/nobody-saw-me.jpg "The face of somebody who has read one article about privacy.")

Behind him, the trail goes up the hill, through the forest and all the way to a shop. The snow has remembered everything he didn't sweep. And Detective Hare has a lantern.

![A trail of paw prints leads from Fennec's door up the snowy hill](images/the-trail.jpg "Swept: about one square metre.")

Private mode has the best name in the whole browser. Incognito! With a hat! It sounds as if you become invisible. In fact it does one job, it does it well, and it's a much smaller job than most people think. To see how small, let's do what the hare does. She doesn't start at Fennec's door. She starts at the far end and walks back.

## Print one: the website

At the end of the trail is the lantern shop, and the shop has eyes.

![The lantern shop with big eyes and a sign: visitor 203.0.113.7](images/visitor.jpg "The bag over the head doesn't help. The address is on the sign.")

Whoever asks for a page has to say where it should be sent. So the shop knows your internet address, in every mode, always. (The one in the picture belongs to a block that is [reserved for examples](https://www.rfc-editor.org/rfc/rfc5737). Nobody lives there.) It isn't your name, but it gives away your provider and roughly your area.

Then Fennec does something we have all done. He logs in.

![Fennec without his disguise, waving at the shop](images/a-name.jpg "Hello, it's me!")

From here on, the shop doesn't have to guess any more. Google says it plainly on [its own help page](https://support.google.com/chrome/answer/9845881): if you sign in to a website in Incognito, the site knows that it's you, and it can follow what you do from that moment on. A private window with an open account is a mask with a name tag.

## Print two: the road

Between your door and the shop there's a road, and somebody runs it. That's your internet provider. Every packet you send goes over its table.

![A moose from the internet provider next to a sledge with a locked chest](images/provider.jpg "He carries everything. What does he see?")

Now, some good news. The chest on the sledge is locked. When the address starts with *https*, nobody on the way can read the page, the search words or the password. Twenty years ago this was rare. Today it's normal, and it protects you in a private window exactly as much as in an ordinary one.

![The hare looks at the locked chest: HTTPS, nobody on the way can read the page](images/locked-chest.jpg "The lock is good. Look at the outside.")

But a chest needs a label, or nobody knows where to take it. When your browser says hello to a site, it usually sends the site's name in the clear, before the lock snaps shut.

![A label hangs on the chest: lantern shop](images/name-tag.jpg "Not what's inside. Only where it's going.")

So the provider can't see *which* lantern. It can see that you were at a lantern shop, and when. Sometimes the label says enough.

This is slowly changing. In March 2026 a standard called [Encrypted Client Hello](https://www.rfc-editor.org/rfc/rfc9849.html) was published, which puts the label inside the chest as well. The big browsers can do it. Many websites can't yet. That's why the reel says "usually", and why I would not rely on it.

## Print three: the Wi-Fi

The box in the corner that blinks is also part of the road. Everything goes through it, and it can read the same labels.

![A Wi-Fi router with a face, and a list: mail, maps, lantern shop, weather](images/admin-log.jpg "On office Wi-Fi this list may have a reader.")

At home that's usually harmless, because nobody looks. In an office, a hostel or a college there's a person whose job it is to run that network, and many systems keep a log. They may see the names of the sites, not the pages. On a computer that belongs to your company they may see a lot more, because the company can install its own software there. No browser mode helps against that.

## Print four: your own computer

Now the trail goes indoors, and this is where it gets a bit embarrassing.

To find a site, your computer has to turn its name into a number. It asks a kind of phone book, and because asking takes time, it writes down the answer for a while. That note is called the *DNS cache*. It belongs to the operating system, not to the browser. So closing the private window doesn't touch it.

![The computer shows a list of saved site addresses: lantern shop, cake shop, balloons](images/dns-cache.jpg "Three little entries that tell a whole story.")

If you have Windows, you can look at it. Open the command prompt and type `ipconfig /displaydns`. To empty it, type `ipconfig /flushdns`. The entries also disappear by themselves after a while. (Caches that remember things a little too long are a theme of their own. [At the toll plaza](/blog/why-fastag-gate-opens-before-you-pay) one of them decides about money.)

## Print five: the thing you kept

And then there's the receipt.

![The hare finds the receipt in the downloads folder: 1 lantern, 1 red bow](images/receipt.jpg "The most common mistake, and no technology is to blame.")

What you download in a private window is a normal file in a normal folder. It stays. So do bookmarks. The browser assumes that you want to keep what you have deliberately saved, and that's reasonable. It just means that the famous private window can end with a file called *invoice.pdf* in the downloads.

## So what did the broom do?

Five prints, and private mode hasn't touched one of them. Here's the sixth place, the one that really is clean.

![Five signs around Fennec's door: website, provider, router, DNS cache, downloads](images/five-prints.jpg "The hare's board. Everything is still there.")

A private window works with a browser that has no past. It starts without your cookies. While you use it, it keeps new cookies and the history to itself. When you close the *last* private window, all of that is thrown away. One forgotten private tab in the background, and the session goes on.

![Fennec at his door with cookies and history: his browser](images/swept.jpg "Place number six: swept, properly.")

| Who or what | After you close the private window |
| --- | --- |
| Browser history | Gone |
| Cookies and logins of that session | Gone |
| Downloads and bookmarks | Still there |
| The computer's DNS cache | Still there for a while |
| The Wi-Fi router | May have the site's name |
| Your internet provider | May have the site's name |
| The website | Has your address, and your name if you logged in |

## Fennec's secret

The hare follows the last print to the door and knocks. She expects a crime. What she finds is balloons, a cake, and a lantern with a red bow.

![The birthday party: a cake, balloons and a new lantern](images/birthday.jpg "Oh.")

It was her birthday present. They share a computer. That's the whole reason for the private window, and it's the perfect one.

![A shared computer shows the history: nothing here](images/shared-computer.jpg "What it's made for.")

Because that's exactly what private mode protects you from: the next person at the same computer. For that it's excellent.

- You buy a present for somebody who uses the same laptop.
- You log in to your mail on a computer in a hotel and don't want to leave the account open.
- You want to see what a page looks like for somebody who has never been there.
- You need two accounts on one site at the same time.

## And if you want more than that?

Then you need other tools, and each of them only moves the problem. A VPN puts the whole sledge into a bigger chest. Your provider and the Wi-Fi only see that you use a VPN. But now the VPN company runs the road, and you have to trust it instead. The website still sees you if you log in.

That the name promises too much has even been discussed in court. In 2020 users sued Google in the USA over tracking in private windows. In the settlement filed in April 2024 the company [agreed to delete or anonymise old records and to explain more clearly](https://www.theregister.com/2024/04/01/google_will_delete_data_incognito/) what it collects. The users got no money out of it. Google had called the lawsuit meritless.

I think the hat is the real problem. If the button said "forget this when I close it", nobody would ever have been disappointed.

![Fennec under a white sheet as a ghost, the hare holds a sign: case closed](images/ghost.jpg "Still not invisible.")

## Try it yourself

You don't have to believe the hare. It takes three minutes on a Windows computer.

1. Type `ipconfig /flushdns` in the command prompt, so that you start with fresh snow.
2. Open a private window, visit a site you never use, and close the window again.
3. Look into the browser history. Nothing there, as promised.
4. Now type `ipconfig /displaydns` and look for the site.

If your browser is set to look up addresses by itself, over an encrypted connection, the list can stay empty. Many browsers do that now, and it's a small step in the right direction. If it isn't, you'll find your paw print there, still fresh.

Case closed, surprise ruined. Which of the five prints did you not expect? Tell us in the comments.

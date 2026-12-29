A thief has left a review for this castle. Five stars.

![Whisper, a polite thief in a cape, stands in the open side door next to a gate full of locks. The review shows five stars](images/five-stars.jpg "Friendly staff, lovely torches.")

*"Five locks on the front gate,"* he writes. *"Very impressive."* Sir Clank, the knight on duty, is quite proud of that.

And the side door? Nobody asked for a password there.

![Whisper leans out of the open side door and tips his hat, right beside the padlocks](images/side-door.jpg "The part Sir Clank didn't mention.")

It's a joke, but it's also a fair description of something that happened in October 2026. Two bugs in PHP made it possible to break into websites without knowing a single password. If you have a website, or you know somebody who does, this one is worth five minutes. You don't have to be a programmer. The answer at the end is short.

## The castle is a website

Think of a website as a castle. You see the towers and the flags. You don't see what the walls are made of.

![A castle with red towers on a green hill](images/website.jpg "Your website, artist's impression.")

Very often it's PHP, a programming language that has been building web pages since the nineties. WordPress is written in it, and so are a great many shops, forums and booking pages.

![The stones in the castle wall are labelled PHP](images/php-walls.jpg "Look closely at the bricks.")

How many? According to [W3Techs](https://w3techs.com/technologies/details/pl-php), PHP runs on about 67 percent of all the websites where they can tell which language is used. That's two out of three castles built from the same bricks.

![Many castles, and most of them fly a PHP flag](images/many-castles.jpg "Same supplier.")

There's nothing wrong with that. Common bricks are well tested. But if there's a crack in the brick, it isn't one castle that has a problem.

On 21 October 2026 the PHP team [released fixes for two such cracks](https://www.tenable.com/blog/php2shell-cve-2026-109618-cve-2026-109619-frequently-asked-questions-about-critical-php-remote). They're listed as CVE-2026-109618 and CVE-2026-109619, and the press called them *PHP2Shell*. Both could be used by strangers, with no login.

![A calendar with October 2026, and two beetles under glass covers](images/two-bugs.jpg "Two bugs, caught. For now.")

I won't explain how an attack works, and you don't need that to protect yourself. But the idea behind this kind of bug is easy to understand, and it's a good one to know. It has caused trouble in browsers, phones and operating systems for decades.

## Every visit gets a room

When you open a web page, the server needs a bit of memory for you. A place to put your name, your shopping basket, the picture you're uploading. In our castle that's a room.

![A board with four rooms, some of them with guests, and Moat the dog asleep at the desk](images/memory-rooms.jpg "Reception. Moat is resting his eyes.")

You arrive, you get a room and a key. You leave, the room is tidied up and given to the next guest. That happens all the time, very quickly, and there's no other way. If every visitor kept their room for ever, the castle would be full by lunchtime.

![Room 3 is free again](images/room-free.jpg "Checked out at eleven, as agreed.")

There's only one rule that must never be broken: whoever gives the room back gives the key back too.

## The forgotten key

You can guess what comes next. In some rare situation, one key wasn't taken back.

![Room 3 has been given back, but a beetle is still holding a key](images/old-key.jpg "One key too many.")

With these bugs it had to do with moments when a request was cut off in the middle, for example because it had used up its memory. That's like a guest who runs out during a fire alarm. The room gets cleared in a hurry, and in the hurry somebody forgets a step.

By itself that's harmless. A key to an empty room, so what? But the room doesn't stay empty. A new guest moves in, with her jewels and her letters.

![A new guest is in the room, and the thief opens the door with the old key](images/new-guest.jpg "She thinks she's alone.")

And the old key still fits.

This is called *use after free*. "Free" is the programmer's word for giving memory back. So it means: used, although it had already been given back.

![Use after free: given back, but still used](images/use-after-free.jpg "Four plain words for a very expensive problem.")

The bad thing isn't only that somebody can look inside. They can also *put something* in the room. And if the castle later reads what's lying there and trusts it, because it thinks it wrote that itself, then the stranger is giving the orders.

![The thief sits on the throne](images/throne.jpg "He only wanted to see the kitchen.")

That's the worst case, and it's called *remote code execution*: somebody far away runs their own programs on your server. They can read the customer list, change pages, send spam, or just wait.

Not every PHP site could be broken into just like that. The security company [Sansec](https://sansec.io/research/php2shell) writes that an attack needs quite specific knowledge of the server, and that mass attacks are less likely than first feared. Its advice in the same breath: update anyway. There's a good reason. According to Tenable's summary, Amazon saw a first attempt on 17 October, four days *before* the fix was published.

## The sixth lock

Sir Clank has heard the news. He acts at once. He puts a sixth lock on the front gate.

![Sir Clank proudly hammers a big red lock with a six on it onto the gate](images/lock-six.jpg "So shiny. So beside the point.")

Sweet. Wrong door.

It's a natural reaction. When we hear "security", we think of passwords. A longer password, a second code on the phone. All of that is good and protects you from many things. It doesn't protect you here, because nobody comes past the place where the password is asked for. The crack is in the wall.

![A crack in the PHP wall, and the word password is crossed out](images/bug-in-wall.jpg "You can't lock a wall.")

| Measure | Helps against stolen passwords | Helps against this bug |
|---|---|---|
| A longer password | Yes | No |
| A code on your phone | Yes | No |
| Updating your theme and plugins | A little | No, it isn't in them |
| Updating PHP and restarting it | No | Yes |

The third row is the one that catches people. In WordPress you see a button for updates, you press it, and everything says *up to date*. But PHP lies underneath. It belongs to the server, and that button doesn't touch it.

## The real fix, and the sleeping guard

What helps is a new version of PHP. In it, old keys open nothing.

![Whisper holds his key and is not getting anywhere](images/nose-key.jpg "It worked yesterday.")

And that should be the end of it. But it isn't, because of Moat.

![Moat, the guard dog, sleeps in his little house with a book called old rules](images/moat-asleep.jpg "He was asleep when the new rules came.")

Moat slept through the update. The new rules are lying in the drawer, but he's still working from the old ones that he learned this morning.

That's quite literally how it is on a server. PHP usually runs as a group of little helpers called *workers*. They start once and then stay awake for a long time, so that they don't have to begin from scratch for each visitor. If you replace the files on the disk, the running workers still have the old code in their heads. Tenable says it clearly: installing the new package doesn't fix processes that are already running.

So somebody has to ring the bell.

![A bell rings, and Moat now holds the new rules](images/restart.jpg "Good morning, Moat.")

*Restart the PHP workers.* It takes a few seconds. And it's the step that's easiest to forget, because the version number on the disk already looks right.

## What to do today

One thing has changed since our video was made. The board in it shows the versions with the October fix. Since then there have been more security releases, including one on 17 December that closes [two further holes](https://www.php.net/ChangeLog-8.php) in the PHP module for the Apache web server. So don't stop at the October number. As of 29 December 2026, these are the newest ones:

| Your PHP branch | Newest version | Security fixes until |
|---|---|---|
| 8.6 | 8.6.1 | End of 2030 |
| 8.5 | 8.5.14 | End of 2029 |
| 8.4 | 8.4.29 | End of 2028 |
| 8.3 | 8.3.38 | End of 2027 |
| 8.2 | 8.2.37 | 31 December 2026 |

If you read this later, look at [php.net](https://www.php.net/supported-versions.php) for the current state. And if you're on 8.2 or something older, plan the move to a newer branch now.

- **If somebody else runs your server**, which is the case with most small websites, write them one sentence: *"Which PHP version is my site running on, and have the workers been restarted since the update?"* A good host will answer that in two lines.
- **If you use WordPress**, you'll find the version under Tools, Site Health, Info, Server.
- **If you run the server yourself**, update PHP, restart PHP-FPM or Apache, and check the version through the web server and not only on the command line. Those can be two different installations.
- **If your site ran unpatched for a while**, have somebody look for unknown files and new admin accounts. An update closes the door. It doesn't throw anybody out who's already inside.

And make a backup first, one that isn't on the same server.

## One star

Last night the thief came back. He tried the side door, he tried his key, and he met a dog who was wide awake.

![The new review shows one star. Moat is wide awake, and the thief looks cross](images/one-star.jpg "Moat got a biscuit for this.")

His new review? One star. *Would not visit again.*

There's no nicer compliment for a castle.

If you'd like another story about thieves and what they leave behind, read [how movie leaks are traced](/blog/how-movie-leaks-are-traced).

And now send this to the person who looks after your website. Do you know off the top of your head which PHP version it runs on?

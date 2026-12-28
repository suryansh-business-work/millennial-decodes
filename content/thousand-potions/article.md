In the cellar of a crooked wizard school there are a thousand bottles, and one of them is cursed. They all look the same and smell the same. If you take one sip from the cursed one, you feel fine all evening, and by morning you have turned purple.

You have ten frogs who volunteer. You have one night. Which bottle is it?

![Fern the cat, Professor Moss and a frog in front of shelves full of bottles: 1 in 1000 is cursed](images/cellar.jpg "A thousand bottles, ten frogs, one night.")

Don't scroll on yet. Try it for a minute. It's a famous puzzle, it appears in job interviews now and then, and it feels impossible at first: a thousand bottles and only ten frogs. The solution is so small that it fits on a beer mat.

(No frogs are harmed. Purple goes away after breakfast.)

## Fern's idea

Fern does what most of us would do. She makes ten groups of a hundred bottles, and every frog takes a sip from every bottle in its group.

In the morning, one frog is purple. Wonderful: nine hundred bottles are harmless. The bad one is among the hundred that are left.

![Ten groups of a hundred bottles, and one of the ten frogs is purple](images/one-group-left.jpg "One purple frog. Still a hundred suspects.")

With a second night she could split the hundred into ten groups of ten, and with a third night she'd have it. But there is no second night.

![Fern next to an hourglass that has run out: 0 nights left](images/no-nights.jpg "A good plan for a different puzzle.")

Look closely at what she wasted. Ten frogs did a whole night of work, and nine of them said the same thing: *not here*. In the morning there were only ten possible results: frog 1 is purple, or frog 2, or frog 3, and so on. Ten results can't tell a thousand bottles apart. It isn't bad luck, it's arithmetic.

So the question isn't really about bottles. It's this: how do we get ten frogs to give us a thousand different answers?

## Give every bottle a name

Professor Moss gives every bottle a number, from 1 to 1000. So far, nothing special. But then he writes the numbers in *binary*, using only zeros and ones.

![Bottles 1 to 5 with their binary numbers: 1, 10, 11, 100, 101](images/binary.jpg "One, two, three, four, five.")

If you've never worked with it: in our usual numbers, the places are worth 1, 10, 100, 1000, always ten times as much. In binary they are worth 1, 2, 4, 8, always twice as much. So 101 is one 4, no 2 and one 1, which makes five.

A place like that, which can only be zero or one, is called a *bit*. With ten bits the places are worth 512, 256, 128, 64, 32, 16, 8, 4, 2 and 1. Switch on all of them and you get 1023. A thousand fits.

![Ten lamps on a string, some on and some off, make the number 960](images/ten-bits.jpg "Ten lamps are enough for every number up to 1023.")

Ten digits. Ten frogs. You may already see where this is going.

## One frog, one digit

Every frog gets one place of the number and looks at nothing else. Frog 1 takes the last digit, frog 2 the one before it, and so on up to frog 10, who takes the first.

The rule is short. Is there a one at your place? Take a sip. Is there a zero? Leave it.

![A frog with a 1 sips, a frog with a 0 skips](images/sip-skip.jpg "That's the complete instruction.")

Take bottle 700. In binary that's 1010111100. Six ones, so six frogs take a sip, and four frogs leave it alone.

![Bottle 700 above ten frogs who show its digits: 1 0 1 0 1 1 1 1 0 0](images/bottle-700.jpg "Every bottle has its own group of tasters.")

No other bottle has exactly these six tasters. That's the heart of the whole thing. In Fern's plan every bottle had one frog, and a hundred bottles had the same one. In this plan every bottle has its own *team*.

It's a busy night, by the way. Every frog has about five hundred bottles to try. Frog 10 has the easiest job with 489.

![A frog between many bottles, the sign says: about 500](images/five-hundred.jpg "Half the cellar, for every single frog.")

## Sunrise

In the morning, nobody has to think any more. The frogs sit down in the right order. Purple is one, green is zero. Read the row.

![At sunrise some frogs in the circle are purple and some are green](images/sunrise.jpg "The frogs are the answer. You only have to read it.")

Purple, green, purple, green, purple, purple, purple, purple, green, green. That's 1010111100, and now add up the places with a one:

**512 + 128 + 32 + 16 + 8 + 4 = 700**

![The label on the bottle says 700, and the sign below: 700 = 1010111100](images/got-you.jpg "Got you.")

The first time I understood this I found it almost unfair. Nobody searched for the bottle. It wrote its own number on ten frogs.

## Why ten?

One frog has two possible mornings, purple or green, so it can tell two bottles apart. Two frogs have four: both green, only the first purple, only the second, both. With every extra frog the number doubles.

![Two frogs on top of each other and the four patterns they can show](images/four-patterns.jpg "Two frogs, four patterns.")

| Frogs | Patterns |
| --- | --- |
| 1 | 2 |
| 2 | 4 |
| 3 | 8 |
| 5 | 32 |
| 10 | 1,024 |
| 20 | 1,048,576 |

Ten frogs give 1,024 patterns, and that's just enough for a thousand bottles. And look at the last line. With twice as many frogs you don't get twice as many bottles, you get more than a million.

![Two very tall towers of frogs in front of the castle](images/twenty-frogs.jpg "Twenty frogs, and a cellar the size of a town.")

This is why computers can find something in huge amounts of data so quickly. Every good yes-or-no question halves what is left. After ten questions, a thousand has become one. After twenty, a million has. The frogs do the same, only that they ask all their questions in the same night.

## You use this every day

A row of yes-or-no bits like this is called a *bitmask*. It sounds like something for a carnival, but it's one of the most useful little tools in programming.

![Fern with a row of cards: 1 yes, 0 no, 1 yes, 1 yes, 0 no](images/bitmask.jpg "Five answers in one small number.")

Imagine an app with ten settings that are either on or off. You could store ten separate values. Or you store one number between 0 and 1023, and every bit of it is one switch. If you've ever typed `chmod 755` on a Linux computer, you've used one: 7 is 111, so the owner may read, write and run the file. 5 is 101, so everybody else may read and run it, but not change it.

And the idea of testing many things together is older than most computers. In 1943 the economist Robert Dorfman [thought about blood tests for soldiers](https://en.wikipedia.org/wiki/Group_testing). Testing every single person was expensive. So mix the samples of a group and test the mixture. If it's clean, the whole group is clean, with a single test. The field is called *group testing*, and it came back into the news during the COVID-19 pandemic, when tests were short.

## The catch

There's one condition in the puzzle that is easy to miss: *exactly one* bottle is cursed.

![Fern next to a table with bottle 700, the sign says: exactly 1 cursed bottle](images/exactly-one.jpg "The small print.")

Let's say it's two, number 700 and number 5. The frogs who drank from 700 turn purple, and those who drank from 5 do too. The patterns lie on top of each other:

| Bottle | Pattern |
| --- | --- |
| 700 | 1010111100 |
| 5 | 0000000101 |
| What you see | 1010111101 |

And 1010111101 is 701. A perfectly harmless bottle. The method doesn't say "I'm not sure". It gives you a wrong answer with a straight face, and I think that's the most useful lesson of the whole puzzle. A clever method is only as good as the promise it's built on. For two cursed bottles you need more frogs and a different plan.

At least one mistake can be noticed. If all the frogs are green in the morning, the pattern is 0000000000, and there's no bottle with the number zero. Then nothing was cursed, or a frog has cheated.

Professor Moss, by the way, celebrates with a sip. From the wrong bottle.

![Professor Moss has turned purple](images/wrong-bottle.jpg "Even professors should read the label.")

## Your turn

Next year the cellar will be bigger: five thousand bottles, one cursed, one night. How many frogs do you need?

![Five thousand bottles, and a question mark for the frogs](images/five-thousand.jpg "Keep doubling until it's enough.")

You have everything you need for it. Take the table from above and keep doubling. Write your answer in the comments.

And if you'd like to see zeros and ones in a completely different job: [in the cinema they hide in the light](/blog/how-movie-leaks-are-traced), and they catch a rat with a phone.

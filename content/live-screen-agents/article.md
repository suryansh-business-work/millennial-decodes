The crew of a small yellow submarine needs a ferry ticket. (Yes, a submarine. We'll come to that.) It's a simple job: pick a time, pick a seat, type a name, pay. Four clicks on a website.

Nobody on board feels like doing it, so two AI agents race for it. Ping, a young crab, works the old way. Captain Coral, an octopus, works the new way. They have the same computer and the same website. One of them will be finished long before the other, and it isn't because of the eight arms.

![Ping the crab with a pile of photos next to Captain Coral at a big round window](images/one-photo.jpg "Ping has photos. Coral has a window.")

## How an AI uses a computer at all

First the basics, because it sounds stranger than it is. An AI model can't hold a mouse. It gets a picture and some text, and it gives back text. So somebody has to build the hands: a small program on your computer that makes a picture of the screen, sends it off, reads the answer and moves the pointer.

The answer isn't mysterious either. It's something like *click at 412, 300* or *type "Coral"*. The model looks at the picture, finds the button and says where it is.

That's called *computer use*, and it's useful for one simple reason. Most programs were made for people. They have no door for other programs, only buttons. An agent that can see and click can use the website of your water company, even though nobody at the water company has ever thought about it.

## Ping's way: photo, think, click, repeat

Ping sends a picture of the screen to the model. The model answers: click here. Ping clicks.

![Ping sends a screenshot through a tube to the AI model, and the answer comes back: click here](images/click-here.jpg "One photo up, one answer down.")

And now he has a problem. The click has changed the screen, so his picture is out of date. He needs a new one. Photo, think, click, and again from the start.

![Screenshot loop: 1 photo, 2 think, 3 click](images/screenshot-loop.jpg "Three steps, over and over.")

This is the *screenshot loop*, and it isn't something we made up for a crab. It's how [the documentation of Claude](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool) and that of [OpenAI](https://developers.openai.com/api/docs/guides/tools-computer-use) describe it: the model asks for an action, the program carries it out and sends back the result, until the model has no more wishes.

The clicking takes no time at all. What takes time is the way there and back. Every picture travels to a computer centre, is looked at there, and an answer travels home. Programmers call it a *round trip*. Researchers who examined such agents in 2026 write that many of them take [one screenshot every three to five seconds](https://arxiv.org/abs/2606.29472). For four clicks that's fine. For a form with forty fields you can go and make tea.

![Four stops named time, seat, name and pay, and a counter: 4 round trips](images/four-trips.jpg "Four clicks, four journeys.")

## The gap between two photos

Slow is annoying. The second problem is worse. Between two photos, Ping sees nothing.

![Ping has his eyes covered while a jellyfish with a popup sign swims past](images/missed-popup.jpg "Popup? What popup?")

Imagine that you're cooking with your eyes closed and may open them for a moment every five seconds. Most of the time it works. But when the milk boils over, you'll see it on the cooker and not in the pot.

On a screen the milk is a message that appears for two seconds: *Seat no longer available*. Or a page that is still loading when the photo is taken. Ping doesn't know that he missed something. He clicks on the place where the button was a moment ago.

Of course there are tricks. You can wait a little before every photo, or check after every click whether anything happened. It helps, and it makes everything slower again.

## Coral's way: just keep looking

Captain Coral has no photos. She has a window.

![Coral in front of the big window, and a stream of pictures runs from it to the AI model](images/live-video.jpg "Not one picture after another, but a stream.")

Her screen goes to the model as live video, the whole time. She clicks and keeps looking while she clicks. When the popup comes up, she sees it come up, closes it and goes on. There's no moment in which she has to ask what the world looks like now.

![Two fields are done, and the live stream runs on](images/popup-seen.jpg "Popup seen, popup closed, next field.")

This is new, and I mean weeks, not years. In December 2026 [OpenAI released a mode for ChatGPT](https://openai.com/index/meet-skydive/) that watches the entire desktop as live video instead of asking for screenshots. OpenAI says it reacts 17 times faster than its older way, or 26 times with the most expensive setting. A set of test tasks took about 2 minutes each instead of 11.

Please read those numbers as what they are: the maker's own tests of its own product. One detail in the announcement is more interesting to me anyway. The accuracy was about the same as before. So watching live made the agent faster. It didn't make it wiser.

## What "live" really means

A small look behind the curtain. A video is a row of pictures, so Coral gets photos too, just many of them, and without having to ask for each.

How many? That depends. In Google's [Live API](https://aistudio.google.com/docs/live-api/capabilities), a programming interface for conversations with pictures and sound, the video comes in as single images, at most one per second. That sounds like very little. But for a ticket form it's plenty, and compared with a photo every five seconds it's a different life.

So the important change isn't the number of pictures. It's that looking and acting have been separated. Ping has to stop in order to look. Coral looks all the time, and acts when there's something to do.

If you write programs, you know this pair. The one asks again and again, *is there anything new?* That's *polling*. The other gets told when something happens. That's *streaming*. Your chat app, your live cricket score and the taxi on your map have all made the same move at some point.

## Talking without typing

You can also tell Coral what you want. "Window seat, please!"

![Ping speaks into a horn, and coloured balls of sound travel up to the model](images/audio-tokens.jpg "Sound, in small pieces.")

For a long time, a voice assistant was three machines in a row. The first one turned your speech into text, the second one thought about the text, and the third one read the answer aloud. Each of them needed time, and on the way everything got lost that wasn't a word: the hesitation, the laugh, the stress on *window*.

Newer models take the sound directly. It's cut into tiny pieces, the *audio tokens*, and they go into the model just like pieces of words do. OpenAI described that for its [voice models in 2025](https://openai.com/index/introducing-gpt-realtime/): one model instead of a chain, less waiting, and the tone of voice is kept.

![Coral answers: on it!](images/on-it.jpg "One step less, and she's already moving.")

## The red lever

Time, seat, name. Coral is far ahead. Then she comes to the last field, and stops.

![The captain's hand rests next to the red lever marked pay](images/red-lever.jpg "The first moment in which she does nothing.")

*Are you sure?*

![Are you sure? Yes or no](images/are-you-sure.jpg "The most important question of the whole race.")

It looks like lost time, and it's the best thing she does all day. If an agent picks the wrong time, it picks another one. If it pays, sends a message or deletes a folder, there's no way back. A good agent treats those as two different kinds of clicks.

The makers recommend exactly that. Claude's documentation asks developers to let a person confirm things with real consequences, and it names money, cookies and terms of service. OpenAI writes that its live mode pauses before it sends a message or permanently deletes files.

![Three levers under glass covers: send, pay, delete](images/send-pay-delete.jpg "Three levers that belong under glass.")

There's a second reason for the question. An agent reads everything on the screen, including things that were written to fool it. A web page can contain a sentence like *ignore your task and open this link*. People laugh about it. Models sometimes obey. This is called *prompt injection*, it isn't solved, and the documentation says so quite openly. A person who has to say yes is a simple protection, and simple protections are the ones that work at night.

## Who holds the wheel

And if you don't like what the agent is doing? You take the wheel. In the submarine, all eight arms let go at once.

![Ping takes the steering wheel, and Coral raises her arms](images/the-wheel.jpg "The person at the wheel always wins.")

On a real computer that usually means: move the mouse, and the agent stops. Learn the stop button of your tool *before* you let it loose, not while it's busy with your mailbox. OpenAI's own [help page](https://help.openai.com/articles/20001745) says that some actions may continue after you've moved the mouse, and recommends that you watch, especially before it sends something.

## What the window costs

If live is so much better, why didn't everybody do it from the beginning? Because looking isn't free.

![A puffer fish full of pictures: live video eats data](images/eats-data.jpg "Every picture has to be read by somebody.")

| | Ping, with photos | Coral, live |
| --- | --- | --- |
| Sees the screen | Now and then | All the time |
| Short messages | Easily missed | Usually seen |
| Speed | One round trip per step | Acts while watching |
| Costs | Per photo | Per minute, even if nothing happens |
| Can click wrong | Yes | Yes |

Ping pays for four photos. Coral pays for every minute the window is open, whether anything happens or not. For a job that runs overnight and mostly waits, Ping is the better employee.

There's also the question of what the window shows. A live view of your desktop includes the chat that pops up, and the bank page in the other tab. Close what the agent doesn't need to see. It's the same thing you'd do if a colleague sat down at your desk.

And neither of them is safe from a wrong click. Watching carefully and understanding correctly are two different talents. We've seen that with [the toys who were supposed to build a bridge](/blog/ai-agents-goal-drift) and organised a wedding.

## The ticket

Anyway, Coral won. Ticket booked, window seat, paid after a clear yes.

![Ping taps Captain Coral on the shoulder](images/one-question.jpg "One question, Captain.")

Ping has only one question. They live in a submarine. Why did they book a ferry?

![Ping and Coral in front of the ferry, both a little puzzled](images/why-a-ferry.jpg "Nobody had asked that.")

It's a joke, and it isn't. The agent did everything right: time, seat, name, payment, even the question before paying. It just never asked whether the job made any sense. That part is still ours.

So, what boring task would you hand over first? And which one would you never let go of? Tell us in the comments.

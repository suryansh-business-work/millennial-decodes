The crystal ball has read five cards out of four hundred. It answers as if it had read them all.

![Orb, a green crystal ball with a monocle, holds five cards in front of a thick book called Dragon Care](images/five-cards.jpg "I read it all! It did not read it all.")

Meanwhile there's a baby dragon crying at the front desk. His name is Biscuit, he's small, he's loud, and he can set fire to things. Inka, the apprentice in this library, needs a good answer quickly.

![Biscuit the baby dragon sits crying at the front desk](images/front-desk.jpg "Customer service, day one.")

So can she trust the crystal ball?

You've probably been in Inka's place. You give an AI a long PDF, a contract or a manual or your whole lecture notes, and you ask it something. The answer comes in three seconds, friendly and confident. It feels as if somebody had read the whole thing for you. With long files, that's often not what happened. Let's go behind the shelf and look.

## First the book gets cut up

*Dragon Care* has 300 pages. Before anybody can search it, the words have to come out of the file.

![Inka stands before the thick book, with a sign that says 300 pages](images/three-hundred-pages.jpg "Nobody wants to read this with a crying dragon in the room.")

In a normal PDF the text is inside and can be pulled out. A scanned page is only a photo of text, though. There a program first has to recognise the letters, and that's called *OCR*, optical character recognition.

![A magnifying glass turns a photo of the word lullaby into letters](images/ocr.jpg "A photo of a word is not yet a word.")

It's the first place where things can go wrong, and the one that gets the least attention. If the scan is crooked or a table falls apart, everything after it works with rubbish. The crystal ball will never tell you, because it doesn't know.

Then come the scissors. The text is cut into small pieces called *chunks*. In our library they are cards, about 400 of them.

![The book turns into about 400 cards flying through the air](images/chunks.jpg "Snip.")

How big should a card be? There's no perfect answer. If it's too small, the sentence that explains it is on the next card. If it's too big, it contains five topics and fits none of them well. To avoid cutting a thought in half, neighbouring cards usually overlap a little. As one real example, [OpenAI's search service](https://developers.openai.com/api/docs/guides/retrieval) cuts pieces of up to 800 tokens by default, and 400 of those are shared with the neighbour. A token is a piece of a word, so that's roughly a page with a generous overlap. Other tools do it differently.

## Every card gets a place in the sky

Now it gets pretty. Every card is turned into a list of numbers, an *embedding*.

![Two cards, a lullaby and nap time, with rows of numbers that are almost the same](images/embedding.jpg "Different words, similar numbers.")

You can think of the numbers as coordinates. Two numbers give you a place on a map. An embedding [often has more than a thousand](https://developers.openai.com/api/docs/guides/embeddings), so it's a place on a rather unusual map. Nobody can picture that, and you don't have to. The one thing that matters is this: cards with a similar *meaning* end up close together.

![A lullaby, nap time and warm milk float close together in the night sky](images/floating.jpg "The cosy corner of the sky.")

So "nap time" floats near "a lullaby", though they don't share a single word. "Fire drill" is a long way off. That's the big difference from the search box you grew up with, which only found the words you typed.

All the cards go into a *vector database*, a cupboard that is good at exactly one question: which cards are closest to this point?

![Inka and Quill in front of a wall of small drawers with page numbers](images/vault.jpg "The vault. Every card remembers its page.")

And please notice when this happens. It's all done *before* you ask anything. That's what the little "processing your file" message is about.

## What calms a dragon?

Now Inka asks her question.

![Inka asks: what calms a dragon?](images/question.jpg "Finally, the actual question.")

The question becomes numbers too, by the same method. So it also gets a place in the sky. Quill, the feather, flies there and takes the five nearest cards: warm milk, a lullaby, belly rubs, shiny gifts, nap time.

![Quill collects the five closest cards](images/closest-five.jpg "Five out of four hundred.")

Only these five are put in front of Orb, together with the question. Orb reads them and writes: *warm milk, page 112.*

![Orb's answer on a scroll: warm milk, page 112](images/warm-milk.jpg "Short, with a page number. We like that.")

Look it up first, then write. This has a name: *RAG*, retrieval augmented generation. It comes from [a research paper from 2020](https://arxiv.org/abs/2005.11401), in which a language model was given a searchable copy of Wikipedia instead of having to know everything by heart.

![RAG: retrieval augmented generation](images/rag.jpg "A big name for looking it up first.")

It's a really good idea. The model can talk about things it never saw in training, such as your rental contract. You can change the file without training anything again. And you can check the page.

Biscuit drinks his milk and purrs.

![Biscuit purrs next to a bowl of warm milk](images/purring.jpg "Case closed. Or is it?")

## Then come the hiccups

A dragon with hiccups is a safety problem. Inka asks again. Quill flies off, and the top card says: *Hiccups? Ice bath!*

![The card says ice bath, but the small label says water dragons](images/water-dragons.jpg "Read the small label at the top.")

It's a good card. It's about dragons and about hiccups. Only it's about *water* dragons, and Biscuit is a fire dragon. Right words, wrong dragon.

And Orb? Orb says "ice bath!", in the same cheerful voice as before.

![Orb says ice bath, exactly as sure as before](images/ice-bath.jpg "Same smile. Wrong bath.")

This is the part worth remembering. Orb didn't lie and didn't make anything up. It read what it was given and summed it up correctly. The mistake happened one step earlier, when the cards were fetched. But you can't hear that, because the tone is the same whether the cards are right or wrong.

| What went wrong | How it looks to you |
|---|---|
| The scan was read badly | A number or name is slightly off |
| The answer was split across two cards | Half an answer, or a missing exception |
| The wrong cards were fetched | A confident answer to a different question |
| The answer isn't in the file at all | Something that sounds plausible |
| You asked about the whole book | A summary of five cards |

The last row is the sneaky one. "Which chapters contradict each other?" or "how often is this mentioned?" can't be answered with five cards, no matter how well they're chosen.

## Four repairs

The wizards have a few remedies, and good tools use several of them.

![Two cards: water dragon hiccups and fire dragon hiccups](images/two-cards.jpg "One word makes the difference.")

**Search twice.** Once by meaning and once by the exact words. Search by meaning is good at "nap time is like a lullaby", but it can blur the little word *fire*. Old-fashioned word search is stubborn and insists on it. Doing both is called *hybrid search*, and it helps a lot with names, article numbers and error codes.

**Sort again.** First fetch more cards than you need, then have a second model compare each one carefully with the question and put them in order. That's *re-ranking*.

![The cards are sorted again, and fire dragon hiccups is now at the top](images/sorted-again.jpg "Fire dragon hiccups, first place.")

How much does it help? Anthropic [published a test](https://www.anthropic.com/engineering/contextual-retrieval) in which the needed piece was missing from the top 20 in 5.7% of cases. With a bit of context added to each card plus word search, it was 2.9%. With re-ranking on top, 1.9%. That's their own data and it measures the search, not the final answer. But the direction is clear, and so is the fact that it isn't zero.

**Show the page.** An answer with a page number can be checked in ten seconds.

![The new answer: tickle its tummy, page 88](images/page-88.jpg "Medically tested on one dragon.")

**Allow "I don't know".** An AI that has to answer will answer. It must be told that "I couldn't find that" is a good answer too.

Inka tries it out. One last question: do dragons snore?

![Orb says: I couldn't find that. Behind it Biscuit is fast asleep](images/not-found.jpg "It isn't in the book. It is in the room, though.")

"I couldn't find that," says Orb. Behind it, Biscuit is snoring. That may be the most honest moment in the whole library.

## Does it always work like this?

No. If your file is short, a tool can simply give the model everything. Models can take in a lot by now: the same Anthropic text says that up to about 200,000 tokens, some 500 pages, you may not need RAG at all. *Dragon Care* would fit. But reading everything again for each question takes time and money, and a company with ten thousand manuals can't do it anyway. So which way did your tool choose? Usually it doesn't say, and it may change from one version to the next.

So here's what I do with a file that matters:

- **Ask for the page and the exact sentence.** Then look at it. If the sentence isn't there, you know enough.
- **Use the words from the document.** If it says "termination", don't ask about "getting out".
- **Name your dragon.** "For a *fire* dragon" is better than "for a dragon". The year, the model, the state, the tariff.
- **Go chapter by chapter** if you want a summary of a long text.
- **Ask what's missing.** "Is there anything about this that you couldn't find?" often works surprisingly well.

An AI with a file is a quick assistant with a stack of cards, and it's a very good one. It's just not somebody who has read the book. If you'd like to see what else can go wrong when an AI is left to itself for longer, read [how AI agents lose sight of their goal](/blog/ai-agents-goal-drift).

Has an AI ever sounded sure, and been wrong, about your file? Tell us in the comments. With the page number, if you have it.

# Questions

The audit is only as good as its questions. A question set built from the brand's own keywords, or one that names the brand, measures whether the model has heard of the company. It says nothing about whether a buyer who has never heard of it would be sent there.

## Where the buyer's words come from

Look for how people describe the problem before they know which product solves it. In order of value:

1. What the person can paste: sales call notes, support tickets, demo request forms, "how did you hear about us" answers, the search terms report of their ads account.
2. Forums and threads where people ask for a recommendation: Reddit, Hacker News, Indie Hackers, product communities, and in Spanish-speaking markets also local forums, Facebook and WhatsApp group screenshots the person shares, and the comments under YouTube videos about the category.
3. Review sites (G2, Capterra, Trustpilot, Product Hunt, app store reviews): the sentence before "so we switched to".
4. Competitors' alternatives and comparison pages: they show which questions competitors are trying to win.
5. Google's "People also ask" and autocomplete for the category, in the market's language and country.

## The mix

For 20 discovery questions in one market:

| type | count | what it tests | example, English | example, Spanish (Argentina) |
|---|---|---|---|---|
| `best` | 4 | the category question, half in category words, half in buyer words | best invoicing app for freelancers | qué app uso para mandar facturas a clientes de afuera |
| `persona` | 3 | a buyer with a size, budget, country or situation | invoicing for a solo designer with clients in 3 currencies | facturar como monotributista a una empresa de EE. UU. |
| `alternatives` | 3 | buyers leaving a competitor | alternatives to Billwise | alternativas a Facturo más baratas |
| `vs` | 2 | competitor against competitor, never the brand | Billwise vs Facturo for freelancers | Billwise o Facturo, cuál conviene |
| `price` | 3 | value and cost | cheapest way to send invoices and get paid | cuánto cobran las apps de facturación |
| `howto` | 5 | a task where a product is one possible answer | how do i stop chasing late invoices | cómo cobro una factura atrasada sin quedar mal con el cliente |

For another total keep the proportions, at least one of each type, and at least half in buyer words.

### Category words and buyer words

Tag each question `words: category` or `words: buyer`. A category question uses the words the industry uses about itself ("invoicing software", "plataforma de facturación"). A buyer question describes the situation and bans those words ("my clients pay 60 days late", "me pagan desde afuera y no sé cómo facturar"). Brands that win the category question often disappear from the buyer one, and that gap is usually the most useful finding of the audit. Write several category questions twice, once in each register.

## Writing for each market

- **Each market gets its own questions, written natively, not translated.** "Best invoicing app" and "mejor app de facturación" are different searches with different answers. In Spanish, write the way the market writes: voseo for Argentina and Uruguay ("¿qué me conviene?", "¿cómo cobro?"), tú for Mexico and most of Latin America, tú or usted for Spain; local terms ("monotributo", "CUIT", "factura E" in Argentina; "CFDI" and "SAT" in Mexico; "autónomo" and "IVA" in Spain); local currencies and payment rails.
- **Outside the US, put the country in the question.** The Claude run has no location: a question with no country in it is answered for whatever country the model assumes, or comes back asking which one. "en argentina", "desde méxico" or a local term only that country uses ("monotributo", "CFDI") is how a buyer there gets a local answer, and how the audit sees the local sources. If buyers really leave the country out, keep a few questions without it and report them apart.
- **Lowercase, short, sometimes without accents or question marks.** That is how people type into a chat box.
- **One question per prompt.** Two questions get two half answers.
- **Never "my app", "this site" or "our project".** A coding agent goes looking for a project on disk. Say "a next.js app", "una tienda en Tiendanube".
- **Never the brand in a discovery question.**

## The table

`geo/prompts.md` holds one table. Ids are unique across all markets, because an answer file is named by its id alone: number discovery questions `p01`, `p02`... straight through every market (a two-market audit goes past `p25`) and branded ones `b01`, `b02`... The scripts refuse a file with a repeated id.

```markdown
| id | market | prompt | type | words |
|---|---|---|---|---|
| p01 | us-en | best invoicing app for freelancers | best | category |
| p02 | us-en | how do i stop chasing clients for late payments | howto | buyer |
| p03 | ar-es | qué app uso para facturarle a clientes de afuera | best | buyer |
| b01 | us-en | what is Ledgerly | branded | category |
```

`type` is one of `best`, `persona`, `alternatives`, `vs`, `price`, `howto`, `branded`. `words` is `category` or `buyer`. The `market` column may be left out when there is one market.

## Branded questions

Up to 5 per audit, kept out of every visibility number. They feed Step 4 (what the answers get wrong):

- what is <brand>
- how much does <brand> cost / cuánto cuesta <brand>
- does <brand> work for <a use case it serves>
- <brand> vs <main competitor>
- is <brand> safe / es confiable <brand> (in regulated categories, always ask this one)

## Size and cost

Each question costs one Claude run (about USD 0.05 with Sonnet; more for questions that need more searching) and, by our estimate (not measured), about a minute per engine by hand. 20 discovery questions and 5 branded ones per market are enough to see patterns; more questions with one sample each are worth more than fewer questions with many samples, unless the person wants to know how stable a single answer is. If they do, ask the 5 questions closest to buying (alternatives, vs, price) twice more into `geo/answers-s2/` and `geo/answers-s3/`, score each with `--answers`, and report "named in 2 of 3 samples", never a single yes or no.

## Bad and good

| Bad | Why | Better |
|---|---|---|
| Ledgerly reviews | names the brand | is it worth paying for invoicing software as a freelancer |
| invoicing | a keyword | best way to send invoices to clients in other countries |
| top 10 accounts receivable automation platforms 2026 | nobody types this | something that chases late invoices for me |
| mejores plataformas de facturación electrónica para PyMEs latinoamericanas | translated, stiff, no country | qué uso para facturar si tengo una pyme en córdoba |

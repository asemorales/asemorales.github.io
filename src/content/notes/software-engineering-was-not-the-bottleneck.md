---
title: "Software engineering was not the bottleneck"
date: 2026-12-02
updated: 2026-12-02
tags: ["technology","management"]
---

The following are simultaneously true:
1. Talent in software engineering is often an organization's largest bottleneck
2. The longest chunk of software development is often the implementation phase
3. Software engineering is not the bottleneck

I argue that this was the case even before [AI-assisted development](https://en.wikipedia.org/wiki/AI-assisted_software_development) arose, and will continue thereafter. Hence, optimizing for speed in software implementation is epistemically misaligned, whether in organizations or [frontier model](https://en.wikipedia.org/wiki/Foundation_model#Frontier_models) development.

***

The [software development lifecycle](https://en.wikipedia.org/wiki/Systems_development_life_cycle) (SDLC) is often said in the order of:

> [!figure]
> ![Planning, analysis, design, implementation, testing and integration, then maintenance, which loops back to planning.](./images/software-engineering-sdlc.svg)

In reality, many [Agile](https://en.wikipedia.org/wiki/Agile_software_development) organizations experience a process as follows:

> [!figure]
> ![Planning, which sometimes goes straight to implementation, then analysis, which also sometimes goes straight to implementation, then design, then implementation, which sometimes goes back to design or back to planning, then testing and integration, which goes back and forth between implementation and testing, and sometimes goes back from testing to design or to planning, then maintenance, which sometimes goes back to implementation, and (hopefully) loops back to planning.](./images/software-engineering-sdlc-agile.svg)

When organizations look at the time spent on each phase, the biggest chunk of [lead time](https://en.wikipedia.org/wiki/Lead_time) is often the implementation (software engineering[^1]) phase.

Simultaneously, attracting highly talented and/or skilled software engineers is difficult due to competition. Hence, software engineers were historically given high salaries, strong employee benefits, remote work arrangements, food and near-office accommodation in top companies, and (in earlier days) a culture where tech companies and startups were idealized as "a group of chill nerds having fun with technical problems"[^2].

These two phenomena, while true in themselves, lead to the superficial solution of hiring more and better software engineers in the hopes of implementing more features and reducing implementation time.

But why is software engineering time-consuming? Even prior to the advent of AI-assisted coding, software development had heaps of libraries and automation tools made to accelerate the process, developed by software developers for software developers. It could be in the process of development itself, but this not seem to be the defining factor[^3]. If it was, the organizational speedups from AI-assisted development should at least be less disappointing than the figures currently suggest. Besides, hiring better engineers (hence the "10x engineer") does usually offer some speedup, but again, is not the defining factor.

It seems, instead, that software engineering takes a superficially large chunk of time due to human factors and iteration.

By this, I mean to say that businesses, or users, often do not know what they want or expect from the software. This was precisely the reason Agile development rose to popularity, since it allowed for more iteration to better suit the software to the user's needs. This applies to both consulting and product business models, except that in the latter, iteration is also defined primarily by market changes and competition.

The other human factors are often organizational: last-minute requests during development, [scope creep](https://en.wikipedia.org/wiki/Scope_creep), non-technical management underestimating the impact of [technical debt](https://en.wikipedia.org/wiki/Technical_debt), miscommunication between technical and non-technical teams, bugs found in previous [sprints](https://en.wikipedia.org/wiki/Scrum_(project_management)#Sprint) carrying over to future sprints, unclear product direction, lack of organizational systems and priorities, and so on. The band-aid solution to many organizational failures is simply to either re-implement (bugfixes, revamps), implement with more breadth (adding new features and products), or implement with more depth (refining existing features and products). It is hardly surprising, then, that implementation should take so much time: in the actual software development lifecycle, every step can jump back to implementation!

> [!figure]
> ![The same SDLC from earlier, but with implementation and all lines pointing to implementation in bold. These arrows come from planning, analysis, design, testing and integration, and maintenance. That is, every step of the SDLC can jump to implementation.](./images/software-engineering-sdlc-implementation.svg)

It is exceedingly strange, then, that organizations and AI assistant developers[^4] fixate on improving development speed and are disappointed by the results of AI-assisted coding. Further, the method of enforcing AI-assisted coding in organizations and measuring developer output by token use is itself an organizational problem subject to [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law).

This is a microcosm of the broader history of progress: whereas technological progress has accelerated by leaps and bounds, the societal problems that most persistently remain are primarily organizational problems. These are relational problems: that of the social sciences, humanities, law, [development studies](https://en.wikipedia.org/wiki/Development_studies), and so on.

On the organizational level, then, one should expect that targeting the organizational issues upon which development is built on should provide the largest speedups and be of the highest priority. This is a harder, relational, and less clearly tractable issue. And if we take this to be a microcosm of the history of progress, we also find that [[what-to-automate#How may we predict what follows the automation of intellectual labor?|relational and humanistic roles will succeed the automation of the knowledge economy]].

[^1]: Since software engineering vs development are often defined inconsistently by source, for this page, I define software engineering as synonymous with both software development and the implementation phase of the SDLC.

[^2]: So much so that technology workers often do not have nor feel the need to have unions, unlike other fields. However, we can expect this to change in the coming years.

[^3]: It can also be argued that enterprise software systems are truly large and labor-intensive, and are often getting larger and larger. I argue later that this falls under human factors, rather than development speed.

[^4]: It can be argued that developers of AI assistants are not doing so primarily for the organizational speedup conferred by assistants (as is suggested by their marketing copy), but moreso because software engineering is a well-paying and highly respected field associated with intelligence.

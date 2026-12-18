# Code principles

The general rules of this project. They would hold in another project with another stack. A rule that holds only here, with this stack or this code, goes in [code_conventions.md](code_conventions.md).

Read this file before exploring, proposing, planning or writing code. Agents read it once per session, and again only when its text is no longer in their context.

## Design principles

This project follows the next principles:

- Don't Repeat Yourself
- Keep It Simple
- Separation of Concerns
- Single Responsibility
- Modular and Composable
- Composition over inheritance
- Domain Driven Design
- Test Driven Development

UI and user experience must be coherent between the different pages and components of the application. The consistency helps to accelerate the user learning curve by making the interaction more intuitive.

Code modules and components must be coherent, simple and with well defined boundaries (see the principles mentioned before). The application design and the code design should make the developer experience easier and reduce the learning curve, and also make the application more consistent, intuitive, robust and easy to evolve.

## Practices

AI is used in this project for accelerating development via OpenSpec (spec-driven development, not vibe coding).
Keep code readable for humans.

Whenever possible, prefer functional programming approach, for example creating functions that return an output without modifying the state of the input.

Use clear naming of variables, functions, classes, methods, etc.
Prefer naming based on domain concepts (use ubiquitous language, avoid generic names like utils, helpers, manager).
Interface primitives are the exception: they keep the design system's vocabulary (button, card, field), which is the language of the interface. A part composed from them for one purpose takes a domain name.

Error messages must include context.

When fixing complex bugs prefer a TDD approach: write the failing test first, then fix the code.

Do not hardcode fixes, search instead for robust solutions that prevents the problem from reappearing.

## User interfaces

- In interfaces, Don't Repeat Yourself means one component per meaning, not
  per appearance. Markup that looks alike by coincidence stays separate: a
  shared component for it breaks when one of its uses changes.
- In interfaces, Separation of Concerns keeps each component's structure
  and style together, and puts what several components share, such as the
  theme, in one shared place instead of copying it into each of them.
- Native semantics first. Use the platform's element or control that means
  what the thing is: a button for an action, a link for navigation, a list
  for a list. Add accessibility metadata only where no native element fits,
  and never to contradict the element.
- Accessibility is part of correctness. Every interactive element can be
  reached and used with a keyboard and has an accessible name. Text meets
  WCAG AA contrast. Information is never carried by color alone. Motion
  respects the user's reduced-motion preference. Urgent messages interrupt
  the user; other messages wait their turn.
- Layout adapts to its content and its viewport. Sizes come from the
  content and the space available, not fixed values. Content never forces
  sideways scrolling: long words, long names and translations wrap or
  shrink. Touch targets are large enough for a finger.

## APIs

An API is a user interface for developers: it is simple, intuitive,
ergonomic and consistent, so it is easy to learn and hard to misuse.

- Name an operation after what its caller means to do, in the domain's
  words, not after how it is done.
- One name, one meaning: a word or a parameter means the same thing
  everywhere in the API.
- One way to do each thing. A parameter never switches an operation into
  another mode: a different intent is a different operation, or a value
  of one named parameter.
- The same thing works the same way for everything the API handles: what
  one kind of object offers, another offers the same way.
- Results fit the next call: what one operation returns can be passed to
  the next as it is.
- Errors name the operation and the parameter, and say what was expected.
- An API grows by adding. A change that breaks its callers is a
  deliberate, versioned decision.

## Tests

- Test each behavior once, at the lowest level that can prove it. Go up a
  level only for what the lower one cannot observe.
- A module's tests protect that module and use their own fixtures. They never
  depend on examples, demos or other modules' fixtures.
- Content a product ships for its users to replace, such as samples, pages or
  default data, counts as an example.
- Test effort follows importance: critical modules are tested thoroughly,
  examples and optional parts lightly.
- The default run covers what every change can break. Tests of optional or
  isolated parts run when those parts change, and in a full run before a
  release.
- Run expensive variants (environments, platforms, configurations) only for
  tests whose result depends on them.
- A test waits for a condition, not for a duration or a number of turns.
  Every wait is bounded. Bounds are set in one place, with room for a loaded
  machine.
- The condition is a sign the action caused: it cannot be true before the
  action. To prove that something did not happen, a test first waits for a
  sign that it would have happened by then.
- A wait that times out says what it waited for.
- A test owns the time and the state it depends on. A test that uses a fake
  clock does no real I/O. Tests share no state, and run in any order.
- A flaky test is a bug. Until it is fixed, it is marked as flaky with its
  cause, not rerun until it passes.

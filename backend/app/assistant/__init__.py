"""Help with writing a rule: a model turns a sentence into a draft, and nothing else.

The model is asked once, in `translate`, and what it sends back is untrusted. Everything a
person is shown about the draft (its sentence, its examples, what it would have done to the
history) is worked out here from the draft itself, by code that asks no model. A draft
decides nothing: it is saved only observing, and a person turns it on.

Nothing that judges a request imports this package. `tests/test_assistant.py` fails if
`app.policy`, `app.routing` or `tollsign_guard` ever does.
"""

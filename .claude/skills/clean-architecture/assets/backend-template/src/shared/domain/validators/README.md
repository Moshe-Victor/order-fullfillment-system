# Domain Validators

This is where pure validation rules that several modules share, such as checking that a value is a UUID (`isUuid`), are defined.

They depend on nothing outside the domain. Entities still decide which error to throw and with which message.

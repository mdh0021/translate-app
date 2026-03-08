export const CARRIERS: Record<string, { label: string; gateway: string }> = {
  att:        { label: "AT&T",              gateway: "txt.att.net" },
  verizon:    { label: "Verizon",           gateway: "vtext.com" },
  tmobile:    { label: "T-Mobile",          gateway: "tmomail.net" },
  sprint:     { label: "Sprint",            gateway: "messaging.sprintpcs.com" },
  cricket:    { label: "Cricket",           gateway: "sms.cricketwireless.net" },
  metro:      { label: "Metro by T-Mobile", gateway: "mymetropcs.com" },
  boost:      { label: "Boost Mobile",      gateway: "sms.myboostmobile.com" },
  uscellular: { label: "US Cellular",       gateway: "email.uscc.net" },
  googlefi:   { label: "Google Fi",         gateway: "msg.fi.google.com" },
};

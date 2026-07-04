// Stop configuration for the London Bus Board app.
// Each stop shows ALL arrivals at that Naptan ID — no route filtering.
//
// To add a new stop later:
//   1. Find its Naptan ID (e.g. via https://bustimes.org or the TfL site)
//   2. Add an entry below with a unique `id`, a display `name`, and the `naptanId`
//   3. Commit + push — GitHub Pages picks it up automatically, no other changes needed.

const STOPS = [
  {
    id: "piccadilly-circus-s",
    name: "Piccadilly Circus",
    subtitle: "Stop S",
    naptanId: "490000179S"
  },
  {
    id: "trocadero-haymarket-k",
    name: "Trocadero / Haymarket",
    subtitle: "Stop K",
    naptanId: "490011791K"
  },
  {
    id: "earls-court-station-a",
    name: "Earls Court Station",
    subtitle: "Stop A",
    naptanId: "490000064A"
  },
  {
    id: "west-cromwell-road-e",
    name: "West Cromwell Road",
    subtitle: "Stop E",
    naptanId: "490014257E"
  },
  {
    id: "hammersmith-bus-station-c",
    name: "Hammersmith Bus Station",
    subtitle: "Stop C",
    naptanId: "490007705D"
  },
  {
    id: "mapleton-road",
    name: "Mapleton Road",
    subtitle: "",
    naptanId: "490009631N"
  },
  {
    id: "hope-street-plantation-wharf-c",
    name: "Hope Street / Plantation Wharf Pier",
    subtitle: "Stop C",
    naptanId: "490011065E"
  },
  {
    id: "hope-street-plantation-wharf-p",
    name: "Hope Street / Plantation Wharf Pier",
    subtitle: "Stop P",
    naptanId: "490011065W2"
  },
  {
    id: "york-gardens-d",
    name: "York Gardens",
    subtitle: "Stop D",
    naptanId: "490009262E"
  },
  {
    id: "battersea-bridge-hester-road-bd",
    name: "Battersea Bridge / Hester Road",
    subtitle: "Stop BD",
    naptanId: "490003683S"
  },
  {
    id: "battersea-park-chelsea-gate-cc",
    name: "Battersea Park / Chelsea Gate",
    subtitle: "Stop CC",
    naptanId: "490005064S"
  }
];

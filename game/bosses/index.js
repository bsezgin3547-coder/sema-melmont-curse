// Every boss controller is listed here once. A new boss adds its file and one line.
import { register } from "../../engine/encounters.js";
import { startEncounter as daelish } from "../daelish-combat.js";
import { startEncounter as deadGeneral } from "../dead-general-combat.js";
import { startEncounter as lacrimosa } from "../lacrimosa-combat.js";
import { startEncounter as nalenia } from "../nalenia-combat.js";
import { startEncounter as plagueDoctor } from "../plague-doctor-combat.js";
import { startEncounter as snough } from "../snough-combat.js";
import { startEncounter as threeWitches } from "../three-witches-combat.js";

register("daelish", daelish);
register("dead_general", deadGeneral);
register("lacrimosa", lacrimosa);
register("nalenia", nalenia);
register("plague_doctor", plagueDoctor);
register("three_witches", threeWitches);
register("snough", snough);

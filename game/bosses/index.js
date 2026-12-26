// Every boss controller is listed here once. A new boss adds its file and one line.
import { register } from "../../engine/encounters.js";
import { startEncounter as lacrimosa } from "../lacrimosa-combat.js";
import { startEncounter as plagueDoctor } from "../plague-doctor-combat.js";

register("lacrimosa", lacrimosa);
register("plague_doctor", plagueDoctor);

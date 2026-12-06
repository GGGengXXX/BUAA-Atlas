import type { Group } from "three";
import { createParkedCoach } from "../../shuttle/coach-mesh.ts";
import { newMainBusStopCoaches } from "./newmain-bus-stop-plan.ts";

export function addNewMainCoaches(group: Group) {
  // BH207 由两校区共用的乘车渲染器接管，东侧泊位只放静态 BH208。
  const parked = newMainBusStopCoaches[1];
  const coach = createParkedCoach(parked);
  coach.position.set(parked.u, 0, parked.v);
  group.add(coach);
}

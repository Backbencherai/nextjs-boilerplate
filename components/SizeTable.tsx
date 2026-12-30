import Link from "next/link";
import { pathOf } from "@/lib/guides";
import { sizes } from "@/lib/site";

export function SizeTable() {
  return (
    <section className="sizes" id="sizes">
      <h2>All court sizes in one table</h2>
      <table role="table">
        <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Sport</th><th role="columnheader" scope="col">Playing area</th><th role="columnheader" scope="col">Allow for</th><th role="columnheader" scope="col">Surface</th></tr></thead>
        <tbody role="rowgroup">
          {sizes.map(([slug, name, area, allow, surface]) => (
            <tr role="row" key={slug}>
              <th role="rowheader" scope="row"><Link href={pathOf(slug)}>{name}</Link></th>
              <td role="cell" data-label="Playing area">{area}</td><td role="cell" data-label="Allow for">{allow}</td><td role="cell" data-label="Surface">{surface}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

# Fixtures

`third-party/owslib/` holds capabilities of real servers, unmodified apart from
their names, from the tests of
[OWSLib](https://github.com/geopython/OWSLib/tree/master/tests/resources), under
the license beside them:

| File            | In OWSLib                                | Server    |
| --------------- | ---------------------------------------- | --------- |
| `geoserver.xml` | `wms_dov_getcapabilities_130.xml`        | GeoServer |
| `mapserver.xml` | `wms_mesonet-caps-130.xml`               | MapServer |
| `arcgis.xml`    | `wms-aasggeothermal-orwellheads-130.xml` | ArcGIS    |

`qgis-server.xml` is written for this repository, with the structure that QGIS
Server gives its capabilities. Real ones in the tests of QGIS are under the GPL.

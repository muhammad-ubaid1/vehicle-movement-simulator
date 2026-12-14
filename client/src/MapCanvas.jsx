import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "./mapLoader";
import {
  formatDistance,
  formatTime
} from "./simulation";


// ============================================================
// WAYPOINT MARKER
// ============================================================

function createWaypointNode(label, type) {
  const node = document.createElement("div");

  node.className =
    `waypoint-marker waypoint-${type}`;

  node.textContent = label;

  return node;
}


// ============================================================
// VEHICLE ICON
// ============================================================

function getVehicleEmoji(type) {
  switch (type) {
    case "truck":
      return "🚚";

    case "van":
      return "🚐";

    case "motorcycle":
      return "🏍️";

    default:
      return "🚗";
  }
}


// ============================================================
// VEHICLE MARKER
// ============================================================

function createVehicleNode(
  type,
  heading
) {
  const node =
    document.createElement("div");

  node.className =
    "vehicle-marker";

  /*
   * Keep the same emoji icons used earlier.
   */
  node.textContent =
    getVehicleEmoji(type);

  /*
   * Rotate the vehicle according to
   * the current road direction.
   */
  node.style.transform =
    `rotate(${heading + 90}deg)`;

  return node;
}


// ============================================================
// MAP COMPONENT
// ============================================================

export default function MapCanvas({
  waypoints,
  routes,
  selectedRouteIndex,
  onRouteSelect,
  onMapClick,
  vehiclePosition,
  vehicleHeading,
  vehicleType,
  progress,
  routesLoading
}) {
  // ==========================================================
  // REFERENCES
  // ==========================================================

  const mapContainerRef =
    useRef(null);

  const mapRef =
    useRef(null);

  const markersRef =
    useRef([]);

  const routeLinesRef =
    useRef([]);

  const vehicleMarkerRef =
    useRef(null);

  const onMapClickRef =
    useRef(onMapClick);

  const onRouteSelectRef =
    useRef(onRouteSelect);


  // ==========================================================
  // STATE
  // ==========================================================

  const [mapError, setMapError] =
    useState("");


  // ==========================================================
  // KEEP CALLBACKS CURRENT
  // ==========================================================

  useEffect(() => {
    onMapClickRef.current =
      onMapClick;
  }, [onMapClick]);


  useEffect(() => {
    onRouteSelectRef.current =
      onRouteSelect;
  }, [onRouteSelect]);


  // ==========================================================
  // INITIALIZE GOOGLE MAP
  // ==========================================================

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      try {
        const {
          google,
          Map,
          AdvancedMarkerElement
        } = await loadGoogleMaps();


        if (
          cancelled ||
          !mapContainerRef.current
        ) {
          return;
        }


        // ------------------------------------------------------
        // CREATE MAP
        // ------------------------------------------------------

        const map =
          new Map(
            mapContainerRef.current,
            {
              center: {
                lat: 28.6139,
                lng: 77.209
              },

              zoom: 12,

              mapTypeControl: true,

              streetViewControl: false,

              fullscreenControl: true,

              clickableIcons: false,

              mapId:
                "DEMO_VEHICLE_SIMULATOR"
            }
          );


        // ------------------------------------------------------
        // MAP CLICK
        // ------------------------------------------------------

        map.addListener(
          "click",
          (event) => {
            if (!event.latLng) {
              return;
            }


            const point = {
              lat:
                event.latLng.lat(),

              lng:
                event.latLng.lng()
            };


            console.log(
              "MAP CLICK:",
              point
            );


            if (
              typeof onMapClickRef.current ===
              "function"
            ) {
              onMapClickRef.current(
                point
              );
            }
          }
        );


        // ------------------------------------------------------
        // STORE MAP
        // ------------------------------------------------------

        mapRef.current =
          map;


        if (
          AdvancedMarkerElement
        ) {
          window.__VehicleMarkerClass =
            AdvancedMarkerElement;
        }

      } catch (error) {

        console.error(
          "Google Maps initialization error:",
          error
        );


        if (!cancelled) {
          setMapError(
            error.message ||
              "Google Maps failed to load."
          );
        }
      }
    }


    initMap();


    return () => {
      cancelled = true;
    };

  }, []);


  // ==========================================================
  // SOURCE / DESTINATION MARKERS
  // ==========================================================

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }


    const google =
      window.google;


    const MarkerClass =
      google?.maps?.marker
        ?.AdvancedMarkerElement ||
      window.__VehicleMarkerClass;


    if (!MarkerClass) {
      return;
    }


    // --------------------------------------------------------
    // REMOVE PREVIOUS MARKERS
    // --------------------------------------------------------

    markersRef.current.forEach(
      (marker) => {
        marker.map = null;
      }
    );


    markersRef.current = [];


    // --------------------------------------------------------
    // CREATE MARKERS
    // --------------------------------------------------------

    waypoints.forEach(
      (point, index) => {

        const isSource =
          index === 0;

        const label =
          isSource
            ? "A"
            : "B";

        const type =
          isSource
            ? "source"
            : "destination";


        const content =
          createWaypointNode(
            label,
            type
          );


        const marker =
          new MarkerClass({
            map:
              mapRef.current,

            position:
              point,

            content:

              content,

            title:
              isSource
                ? "Source"
                : "Destination",

            zIndex:
              200
          });


        markersRef.current.push(
          marker
        );

      }
    );

  }, [waypoints]);


  // ==========================================================
  // DRAW ROAD ROUTES
  // ==========================================================

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }


    const google =
      window.google;


    // --------------------------------------------------------
    // REMOVE OLD ROUTES
    // --------------------------------------------------------

    routeLinesRef.current.forEach(
      (line) => {
        line.setMap(null);
      }
    );


    routeLinesRef.current = [];


    if (
      !routes ||
      routes.length === 0
    ) {
      return;
    }


    // --------------------------------------------------------
    // DRAW ALL ROUTES
    // --------------------------------------------------------

    routes.forEach(
      (route, index) => {

        const isSelected =
          index ===
          selectedRouteIndex;


        const line =
          new google.maps.Polyline({
            map:
              mapRef.current,

            path:
              route.path,

            geodesic:
              false,

            strokeColor:
              isSelected
                ? "#2563eb"
                : "#64748b",

            strokeOpacity:
              isSelected
                ? 0.95
                : 0.45,

            strokeWeight:
              isSelected
                ? 7
                : 4,

            zIndex:
              isSelected
                ? 20
                : 10,

            clickable:
              true
          });


        // ------------------------------------------------------
        // SELECT ROUTE BY CLICKING IT
        // ------------------------------------------------------

        line.addListener(
          "click",
          () => {

            if (
              typeof onRouteSelectRef.current ===
              "function"
            ) {
              onRouteSelectRef.current(
                index
              );
            }

          }
        );


        routeLinesRef.current.push(
          line
        );

      }
    );


    // --------------------------------------------------------
    // FIT SELECTED ROUTE
    // --------------------------------------------------------

    const selectedRoute =
      routes[
        selectedRouteIndex
      ] ||
      routes[0];


    if (
      selectedRoute?.path?.length
    ) {

      const bounds =
        new google.maps.LatLngBounds();


      selectedRoute.path.forEach(
        (point) => {
          bounds.extend(
            point
          );
        }
      );


      mapRef.current.fitBounds(
        bounds,
        80
      );

    }

  }, [
    routes,
    selectedRouteIndex
  ]);


  // ==========================================================
  // VEHICLE MARKER
  // ==========================================================

  useEffect(() => {

    const map =
      mapRef.current;


    if (
      !map ||
      !vehiclePosition
    ) {

      if (
        vehicleMarkerRef.current
      ) {
        vehicleMarkerRef.current.map =
          null;
      }

      return;
    }


    const google =
      window.google;


    const MarkerClass =
      google?.maps?.marker
        ?.AdvancedMarkerElement ||
      window.__VehicleMarkerClass;


    if (!MarkerClass) {
      return;
    }


    // --------------------------------------------------------
    // CREATE TRANSPARENT VEHICLE ICON
    // --------------------------------------------------------

    const vehicleNode =
      createVehicleNode(
        vehicleType,
        vehicleHeading
      );


    // --------------------------------------------------------
    // CREATE VEHICLE MARKER
    // --------------------------------------------------------

    if (
      !vehicleMarkerRef.current
    ) {

      vehicleMarkerRef.current =
        new MarkerClass({

          map,

          position: {
            lat:
              vehiclePosition.lat,

            lng:
              vehiclePosition.lng
          },

          content:
            vehicleNode,

          title:
            "Simulated vehicle",

          zIndex:
            1000,

          /*
           * IMPORTANT:
           *
           * AdvancedMarkerElement normally uses
           * the bottom-center of the content as
           * the geographic anchor.
           *
           * We want the CENTER of the icon to
           * sit exactly on the road.
           */
          anchorLeft:
            "-50%",

          anchorTop:
            "-50%"
        });

    } else {

      // ------------------------------------------------------
      // UPDATE EXISTING VEHICLE
      // ------------------------------------------------------

      vehicleMarkerRef.current.map =
        map;


      vehicleMarkerRef.current.position =
        {
          lat:
            vehiclePosition.lat,

          lng:
            vehiclePosition.lng
        };


      vehicleMarkerRef.current.content =
        vehicleNode;


      /*
       * Re-apply center anchor.
       */
      vehicleMarkerRef.current.anchorLeft =
        "-50%";

      vehicleMarkerRef.current.anchorTop =
        "-50%";

    }

  }, [
    vehiclePosition,
    vehicleHeading,
    vehicleType
  ]);


  // ==========================================================
  // CLEANUP
  // ==========================================================

  useEffect(() => {
    return () => {

      // ------------------------------------------------------
      // MARKERS
      // ------------------------------------------------------

      markersRef.current.forEach(
        (marker) => {
          marker.map = null;
        }
      );


      // ------------------------------------------------------
      // ROUTES
      // ------------------------------------------------------

      routeLinesRef.current.forEach(
        (line) => {
          line.setMap(null);
        }
      );


      // ------------------------------------------------------
      // VEHICLE
      // ------------------------------------------------------

      if (
        vehicleMarkerRef.current
      ) {
        vehicleMarkerRef.current.map =
          null;
      }

    };
  }, []);


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="map-wrap">

      {/* =====================================================
          MAP
      ====================================================== */}

      <div
        ref={mapContainerRef}
        className="map-canvas"
      />


      {/* =====================================================
          AVAILABLE ROUTES
      ====================================================== */}

      {routes &&
        routes.length > 0 && (

          <div className="route-selector">

            <div className="route-selector-title">
              AVAILABLE ROUTES
            </div>


            {routes.map(
              (route, index) => {

                const active =
                  index ===
                  selectedRouteIndex;


                return (
                  <button
                    key={
                      route.id ??
                      index
                    }

                    type="button"

                    className={
                      `route-choice ${
                        active
                          ? "active"
                          : ""
                      }`
                    }

                    onClick={() =>
                      onRouteSelect(
                        index
                      )
                    }
                  >

                    <div className="route-choice-number">
                      {index + 1}
                    </div>


                    <div className="route-choice-info">

                      <strong>
                        {route.label ||
                          `Route ${index + 1}`}
                      </strong>


                      <span>
                        {formatDistance(
                          route.distanceMeters
                        )}

                        {" · "}

                        {formatTime(
                          route.durationSeconds
                        )}
                      </span>

                    </div>


                    {index === 0 && (
                      <span className="best-route-badge">
                        BEST
                      </span>
                    )}

                  </button>
                );

              }
            )}

          </div>
        )}


      {/* =====================================================
          ROUTE LOADING
      ====================================================== */}

      {routesLoading && (

        <div className="route-loading">

          <div className="loading-spinner" />

          <div>

            <strong>
              Finding road routes
            </strong>

            <span>
              Looking for the best available paths...
            </span>

          </div>

        </div>

      )}


      {/* =====================================================
          MAP ERROR
      ====================================================== */}

      {mapError && (

        <div className="map-error">

          <strong>
            Google Maps could not be loaded
          </strong>

          <span>
            {mapError}
          </span>

        </div>

      )}


      {/* =====================================================
          PROGRESS
      ====================================================== */}

      {!mapError &&
        progress > 0 && (

          <div className="map-progress">

            <div
              style={{
                width:
                  `${progress}%`
              }}
            />

          </div>

        )}

    </div>
  );
}
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  Navigation,
  Sun,
  Moon,
  Activity
} from "lucide-react";

import MapCanvas from "./MapCanvas";
import ControlPanel from "./ControlPanel";
import SavedSimulations from "./SavedSimulations";

import {
  deleteSimulation,
  getSimulations,
  saveSimulation
} from "./api";

import {
  buildSegments,
  formatDistance,
  formatTime,
  pointAtDistance
} from "./simulation";

import { loadGoogleMaps } from "./mapLoader";


export default function App() {

  // =========================================================
  // BASIC APPLICATION STATE
  // =========================================================

  const [waypoints, setWaypoints] =
    useState([]);

  const [vehicleType, setVehicleType] =
    useState("car");

  const [speedMultiplier, setSpeedMultiplier] =
    useState(2);

  const [distanceTravelled, setDistanceTravelled] =
    useState(0);

  /*
   * Ref is used for animation because updating a ref
   * does not cause React to re-render on every frame.
   */
  const distanceRef =
    useRef(0);

  const [isPlaying, setIsPlaying] =
    useState(false);

  const [theme, setTheme] =
    useState("dark");

  const [simulations, setSimulations] =
    useState([]);

  const [message, setMessage] =
    useState("");

  const [name, setName] =
    useState("Simulation Demo");


  // =========================================================
  // ROUTE STATE
  // =========================================================

  const [routes, setRoutes] =
    useState([]);

  const [selectedRouteIndex, setSelectedRouteIndex] =
    useState(0);

  const [routesLoading, setRoutesLoading] =
    useState(false);


  // =========================================================
  // ANIMATION REFS
  // =========================================================

  const animationRef =
    useRef(null);

  const lastFrameRef =
    useRef(null);


  // =========================================================
  // CURRENT SELECTED ROUTE
  // =========================================================

  const selectedRoute =
    routes[selectedRouteIndex] ||
    routes[0] ||
    null;


  // =========================================================
  // BUILD GEOMETRY FROM THE SELECTED ROAD ROUTE
  // =========================================================

  /*
   * IMPORTANT:
   *
   * selectedRoute.path contains Google's road-following
   * coordinates.
   *
   * Therefore the vehicle will move along the actual
   * road rather than from A directly to B.
   */

  const geometry = useMemo(() => {

    return buildSegments(
      selectedRoute?.path || []
    );

  }, [selectedRoute]);


  const animationDistance =
    geometry.totalDistance || 0;


  // =========================================================
  // PROGRESS
  // =========================================================

  const progress =
    animationDistance > 0
      ? Math.min(
          100,
          (
            distanceTravelled /
            animationDistance
          ) * 100
        )
      : 0;


  // =========================================================
  // CURRENT VEHICLE POSITION
  // =========================================================

  const vehiclePosition =
    selectedRoute &&
    geometry.segments.length > 0
      ? pointAtDistance(
          geometry.segments,
          distanceTravelled
        )
      : null;


  // =========================================================
  // ETA
  // =========================================================

  const etaSeconds =
    selectedRoute
      ? Math.max(
          0,
          (
            (
              selectedRoute.durationSeconds ||
              0
            ) *
            (1 - progress / 100)
          ) /
          speedMultiplier
        )
      : Infinity;


  // =========================================================
  // TOAST / MESSAGE
  // =========================================================

  const showMessage =
    useCallback((text) => {

      setMessage(text);

      window.setTimeout(() => {
        setMessage("");
      }, 3000);

    }, []);


  // =========================================================
  // LOAD SAVED SIMULATIONS
  // =========================================================

  useEffect(() => {

    getSimulations()

      .then((data) => {
        setSimulations(
          Array.isArray(data)
            ? data
            : []
        );
      })

      .catch((error) => {

        console.error(
          "Failed to load simulations:",
          error
        );

        showMessage(
          "Could not connect to backend."
        );

      });

  }, [showMessage]);


  // =========================================================
  // THEME
  // =========================================================

  useEffect(() => {

    document.documentElement.dataset.theme =
      theme;

  }, [theme]);


  // =========================================================
  // CALCULATE ROAD ROUTES
  // =========================================================

  useEffect(() => {

    let cancelled = false;


    async function calculateRoutes() {

      // -------------------------------------------------------
      // We only calculate alternatives for exactly
      // two endpoints:
      //
      // A = source
      // B = destination
      // -------------------------------------------------------

      if (waypoints.length !== 2) {

        setRoutes([]);

        setSelectedRouteIndex(0);

        setRoutesLoading(false);

        return;
      }


      // -------------------------------------------------------
      // RESET SIMULATION
      // -------------------------------------------------------

      setRoutesLoading(true);

      setRoutes([]);

      setSelectedRouteIndex(0);

      distanceRef.current = 0;

      setDistanceTravelled(0);

      setIsPlaying(false);


      try {

        // -----------------------------------------------------
        // LOAD GOOGLE ROUTES LIBRARY
        // -----------------------------------------------------

        const {
          Route,
          RouteLabel
        } = await loadGoogleMaps();


        if (!Route) {
          throw new Error(
            "Google Maps Routes library could not be loaded."
          );
        }


        // -----------------------------------------------------
        // VEHICLE TRAVEL MODE
        // -----------------------------------------------------

        /*
         * Google Maps JavaScript Routes currently uses:
         *
         * DRIVING
         * TWO_WHEELER
         */

        const travelMode =
          vehicleType === "motorcycle"
            ? "TWO_WHEELER"
            : "DRIVING";


        // -----------------------------------------------------
        // ROUTE REQUEST
        // -----------------------------------------------------

        const request = {

          origin: {
            lat:
              waypoints[0].lat,

            lng:
              waypoints[0].lng
          },


          destination: {
            lat:
              waypoints[1].lat,

            lng:
              waypoints[1].lng
          },


          travelMode,


          /*
           * Traffic-aware routing is useful for
           * comparing travel times.
           *
           * Google permits routingPreference for
           * DRIVING and TWO_WHEELER.
           */

          routingPreference:
            "TRAFFIC_AWARE",


          /*
           * Ask Google for alternative routes.
           *
           * The API can return the default route plus
           * alternative routes when they are available.
           */

          computeAlternativeRoutes:
            true,


          /*
           * Field mask is required by the current
           * JavaScript Routes API.
           */

          fields: [
            "path",
            "routeLabels",
            "viewport",
            "distanceMeters",
            "durationMillis",
            "description"
          ]

        };


        // -----------------------------------------------------
        // CALCULATE
        // -----------------------------------------------------

        const result =
          await Route.computeRoutes(
            request
          );


        if (cancelled) {
          return;
        }


        // -----------------------------------------------------
        // NO ROUTES
        // -----------------------------------------------------

        if (
          !result ||
          !result.routes ||
          result.routes.length === 0
        ) {

          setRoutes([]);

          showMessage(
            "No road route could be found."
          );

          return;
        }


        // -----------------------------------------------------
        // NORMALIZE GOOGLE ROUTES
        // -----------------------------------------------------

        const normalizedRoutes =
          result.routes.map(
            (route, index) => {

              // ---------------------------------------------
              // IDENTIFY DEFAULT / BEST ROUTE
              // ---------------------------------------------

              const isDefault =
                route.routeLabels?.includes(
                  RouteLabel.DEFAULT_ROUTE
                );


              // ---------------------------------------------
              // CONVERT GOOGLE LATLNG OBJECTS
              // INTO SIMPLE { lat, lng } OBJECTS
              // ---------------------------------------------

              const path =
                (route.path || []).map(
                  (point) => {

                    const lat =
                      typeof point.lat ===
                      "function"
                        ? point.lat()
                        : point.lat;


                    const lng =
                      typeof point.lng ===
                      "function"
                        ? point.lng()
                        : point.lng;


                    return {
                      lat,
                      lng
                    };

                  }
                );


              return {

                id:
                  index,


                label:
                  isDefault
                    ? "Recommended"
                    : `Alternative ${index}`,


                isDefault,


                path,


                viewport:
                  route.viewport ||
                  null,


                distanceMeters:
                  Number(
                    route.distanceMeters ||
                    0
                  ),


                durationSeconds:
                  Number(
                    route.durationMillis ||
                    0
                  ) / 1000,


                description:
                  route.description ||
                  ""

              };

            }
          );


        // -----------------------------------------------------
        // PUT DEFAULT ROUTE FIRST
        // -----------------------------------------------------

        normalizedRoutes.sort(
          (a, b) => {

            if (
              a.isDefault ===
              b.isDefault
            ) {
              return 0;
            }


            return a.isDefault
              ? -1
              : 1;

          }
        );


        // -----------------------------------------------------
        // SAVE ROUTES
        // -----------------------------------------------------

        setRoutes(
          normalizedRoutes
        );

        setSelectedRouteIndex(0);


        // -----------------------------------------------------
        // USER FEEDBACK
        // -----------------------------------------------------

        if (
          normalizedRoutes.length > 1
        ) {

          showMessage(
            `${normalizedRoutes.length} routes available.`
          );

        } else {

          showMessage(
            "Recommended route found."
          );

        }

      } catch (error) {

        if (cancelled) {
          return;
        }


        console.error(
          "Route calculation failed:",
          error
        );


        setRoutes([]);


        showMessage(
          error.message ||
            "Failed to calculate routes."
        );

      } finally {

        if (!cancelled) {
          setRoutesLoading(false);
        }

      }
    }


    calculateRoutes();


    return () => {
      cancelled = true;
    };

  }, [
    waypoints,
    vehicleType,
    showMessage
  ]);


  // =========================================================
  // VEHICLE ANIMATION
  // =========================================================

  useEffect(() => {

    if (
      !isPlaying ||
      animationDistance <= 0 ||
      !selectedRoute
    ) {

      return;
    }


    const tick = (timestamp) => {

      // -----------------------------------------------------
      // FIRST FRAME
      // -----------------------------------------------------

      if (!lastFrameRef.current) {

        lastFrameRef.current =
          timestamp;

      }


      // -----------------------------------------------------
      // TIME SINCE LAST FRAME
      // -----------------------------------------------------

      const deltaSeconds =
        Math.min(
          (
            timestamp -
            lastFrameRef.current
          ) / 1000,
          0.08
        );


      lastFrameRef.current =
        timestamp;


      // -----------------------------------------------------
      // SIMULATED SPEED
      // -----------------------------------------------------

      /*
       * Base speed:
       *
       * 12 m/s ≈ 43 km/h
       *
       * 1× = 12 m/s
       * 2× = 24 m/s
       * 4× = 48 m/s
       */

      const simulatedSpeed =
        12 *
        speedMultiplier;


      // -----------------------------------------------------
      // NEW DISTANCE
      // -----------------------------------------------------

      const nextDistance =
        distanceRef.current +
        (
          simulatedSpeed *
          deltaSeconds
        );


      // -----------------------------------------------------
      // DESTINATION REACHED
      // -----------------------------------------------------

      if (
        nextDistance >=
        animationDistance
      ) {

        distanceRef.current =
          animationDistance;

        setDistanceTravelled(
          animationDistance
        );

        setIsPlaying(false);

        lastFrameRef.current =
          null;


        showMessage(
          "Vehicle reached destination."
        );


        return;
      }


      // -----------------------------------------------------
      // UPDATE POSITION
      // -----------------------------------------------------

      distanceRef.current =
        nextDistance;

      setDistanceTravelled(
        nextDistance
      );


      // -----------------------------------------------------
      // NEXT FRAME
      // -----------------------------------------------------

      animationRef.current =
        requestAnimationFrame(
          tick
        );

    };


    animationRef.current =
      requestAnimationFrame(
        tick
      );


    // -------------------------------------------------------
    // CLEANUP
    // -------------------------------------------------------

    return () => {

      if (
        animationRef.current
      ) {

        cancelAnimationFrame(
          animationRef.current
        );

      }


      animationRef.current =
        null;


      lastFrameRef.current =
        null;

    };

  }, [
    isPlaying,
    animationDistance,
    speedMultiplier,
    selectedRoute,
    showMessage
  ]);


  // =========================================================
  // MAP CLICK
  // =========================================================

  const handleMapClick =
    useCallback((point) => {

      console.log(
        "Selected map point:",
        point
      );


      // -------------------------------------------------------
      // STOP VEHICLE
      // -------------------------------------------------------

      setIsPlaying(false);


      // -------------------------------------------------------
      // RESET POSITION
      // -------------------------------------------------------

      distanceRef.current = 0;

      setDistanceTravelled(0);


      // -------------------------------------------------------
      // SOURCE / DESTINATION LOGIC
      // -------------------------------------------------------

      setWaypoints(
        (current) => {

          /*
           * FIRST CLICK
           *
           * A = source
           */

          if (
            current.length === 0
          ) {

            return [
              point
            ];

          }


          /*
           * SECOND CLICK
           *
           * B = destination
           */

          if (
            current.length === 1
          ) {

            return [
              ...current,
              point
            ];

          }


          /*
           * THIRD CLICK
           *
           * Start a new route.
           *
           * New point becomes source.
           */

          return [
            point
          ];

        }
      );

    }, []);


  // =========================================================
  // SELECT ALTERNATIVE ROUTE
  // =========================================================

  const handleRouteSelect =
    useCallback((index) => {

      if (
        index < 0 ||
        index >= routes.length
      ) {

        return;
      }


      setSelectedRouteIndex(
        index
      );


      // Restart selected route
      distanceRef.current = 0;

      setDistanceTravelled(0);

      setIsPlaying(false);


      const route =
        routes[index];


      if (route) {

        showMessage(
          `${route.label} selected.`
        );

      }

    }, [
      routes,
      showMessage
    ]);


  // =========================================================
  // UNDO
  // =========================================================

  const handleUndo = () => {

    setWaypoints(
      (current) => {

        if (
          current.length === 0
        ) {
          return current;
        }


        return current.slice(
          0,
          -1
        );

      }
    );


    setRoutes([]);

    setSelectedRouteIndex(0);

    distanceRef.current = 0;

    setDistanceTravelled(0);

    setIsPlaying(false);

  };


  // =========================================================
  // CLEAR ROUTE
  // =========================================================

  const handleClear = () => {

    setWaypoints([]);

    setRoutes([]);

    setSelectedRouteIndex(0);

    distanceRef.current = 0;

    setDistanceTravelled(0);

    setIsPlaying(false);

    showMessage(
      "Route cleared."
    );

  };


  // =========================================================
  // PLAY / PAUSE
  // =========================================================

  const handlePlayPause = () => {

    if (!selectedRoute) {

      showMessage(
        "Calculate a route first."
      );

      return;
    }


    // If vehicle has reached destination,
    // start again from beginning.

    if (
      distanceRef.current >=
      animationDistance
    ) {

      distanceRef.current = 0;

      setDistanceTravelled(0);

    }


    setIsPlaying(
      (current) => !current
    );

  };


  // =========================================================
  // RESTART
  // =========================================================

  const handleRestart = () => {

    if (!selectedRoute) {

      showMessage(
        "Calculate a route first."
      );

      return;
    }


    distanceRef.current = 0;

    setDistanceTravelled(0);

    setIsPlaying(true);

  };


  // =========================================================
  // SAVE SIMULATION
  // =========================================================

  const handleSave =
    async () => {

      if (!selectedRoute) {

        showMessage(
          "Calculate a route before saving."
        );

        return;
      }


      const simulationName =
        window.prompt(
          "Simulation name:",
          name ||
            "My Route"
        );


      if (
        !simulationName?.trim()
      ) {

        return;

      }


      setName(
        simulationName.trim()
      );


      try {

        const saved =
          await saveSimulation({
            name:
              simulationName.trim(),

            vehicleType,

            speedMultiplier,

            waypoints
          });


        setSimulations(
          (current) => [

            saved,

            ...current

          ]
        );


        showMessage(
          "Simulation saved to PostgreSQL."
        );

      } catch (error) {

        console.error(
          "Save error:",
          error
        );


        showMessage(
          error.message ||
            "Failed to save simulation."
        );

      }

    };


  // =========================================================
  // LOAD SAVED SIMULATION
  // =========================================================

  const handleLoad =
    (simulation) => {

      setName(
        simulation.name ||
          "Loaded Route"
      );


      setVehicleType(
        simulation.vehicleType ||
          "car"
      );


      setSpeedMultiplier(
        Number(
          simulation.speedMultiplier ||
            1
        )
      );


      const loadedWaypoints =
        Array.isArray(
          simulation.waypoints
        )
          ? simulation.waypoints
          : [];


      setWaypoints(
        loadedWaypoints
      );


      distanceRef.current = 0;

      setDistanceTravelled(0);

      setIsPlaying(false);


      setRoutes([]);

      setSelectedRouteIndex(0);


      showMessage(
        `Loaded "${simulation.name}".`
      );

    };


  // =========================================================
  // DELETE SAVED SIMULATION
  // =========================================================

  const handleDelete =
    async (id) => {

      try {

        await deleteSimulation(
          id
        );


        setSimulations(
          (current) =>
            current.filter(
              (item) =>
                item.id !== id
            )
        );


        showMessage(
          "Simulation deleted."
        );

      } catch (error) {

        console.error(
          "Delete error:",
          error
        );


        showMessage(
          error.message ||
            "Failed to delete simulation."
        );

      }

    };


  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="app-shell">

      {/* ====================================================
          TOP BAR
      ===================================================== */}

      <header className="topbar">

        {/* LEFT */}

        <div className="top-left">

          <div className="status-dot" />

          <span>
            SIMULATION ONLINE
          </span>

        </div>


        {/* CENTER */}

        <div className="top-center">

          <Navigation
            size={17}
          />

          <span>
            Interactive vehicle route designer
          </span>

        </div>


        {/* RIGHT */}

        <div className="top-right">

          <button
            type="button"
            className="theme-btn"
            title="Toggle theme"

            onClick={() =>
              setTheme(
                (current) =>
                  current ===
                  "dark"
                    ? "light"
                    : "dark"
              )
            }
          >

            {theme === "dark" ? (
              <Sun size={17} />
            ) : (
              <Moon size={17} />
            )}

          </button>


          <span className="system-label">
            PERN
          </span>

        </div>

      </header>


      {/* ====================================================
          MAIN WORKSPACE
      ===================================================== */}

      <main className="workspace">

        {/* ==================================================
            LEFT CONTROL PANEL
        =================================================== */}

        <ControlPanel

          waypointCount={
            waypoints.length
          }


          vehicleType={
            vehicleType
          }


          setVehicleType={
            setVehicleType
          }


          speedMultiplier={
            speedMultiplier
          }


          setSpeedMultiplier={
            setSpeedMultiplier
          }


          isPlaying={
            isPlaying
          }


          onPlayPause={
            handlePlayPause
          }


          onRestart={
            handleRestart
          }


          onClear={
            handleClear
          }


          onUndo={
            handleUndo
          }


          onSave={
            handleSave
          }


          distance={
            formatDistance(
              selectedRoute
                ?.distanceMeters ||
                0
            )
          }


          eta={
            formatTime(
              etaSeconds
            )
          }


          progress={
            progress
          }


          // ==============================================
          // ROUTE PROPS
          // ==============================================

          routes={
            routes
          }


          selectedRouteIndex={
            selectedRouteIndex
          }


          onRouteSelect={
            handleRouteSelect
          }


          routesLoading={
            routesLoading
          }

        />


        {/* ==================================================
            MAP AREA
        =================================================== */}

        <section className="map-column">

          {/* ================================================
              MAP TOOLBAR
          ================================================= */}

          <div className="map-toolbar">

            <div className="route-title">

              <Activity
                size={17}
              />

              <div>

                <strong>
                  {name}
                </strong>


                <span>

                  {routesLoading

                    ? "Finding available road routes..."

                    : selectedRoute

                    ? `${selectedRoute.label} selected`

                    : waypoints.length === 1

                    ? "Now click the destination"

                    : "Click the source and destination on the map"}

                </span>

              </div>

            </div>


            <div className="live-stat">

              <span>
                LIVE
              </span>


              <strong>
                {progress.toFixed(0)}%
              </strong>

            </div>

          </div>


          {/* ================================================
              GOOGLE MAP
          ================================================= */}

          <MapCanvas

            waypoints={
              waypoints
            }


            routes={
              routes
            }


            selectedRouteIndex={
              selectedRouteIndex
            }


            onRouteSelect={
              handleRouteSelect
            }


            /*
             * IMPORTANT:
             *
             * This was missing in your uploaded file.
             * Without this, clicking the map cannot
             * update waypoints.
             */

            onMapClick={
              handleMapClick
            }


            vehiclePosition={
              vehiclePosition
            }


            vehicleHeading={
              vehiclePosition?.heading ||
              0
            }


            vehicleType={
              vehicleType
            }


            progress={
              progress
            }


            routesLoading={
              routesLoading
            }

          />


          {/* ================================================
              SAVED SIMULATIONS
          ================================================= */}

          <SavedSimulations

            simulations={
              simulations
            }


            onLoad={
              handleLoad
            }


            onDelete={
              handleDelete
            }

          />

        </section>

      </main>


      {/* ====================================================
          TOAST
      ===================================================== */}

      {message && (

        <div className="toast">

          {message}

        </div>

      )}

    </div>
  );
}
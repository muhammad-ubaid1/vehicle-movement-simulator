import { Loader } from "@googlemaps/js-api-loader";

let mapsPromise = null;

export function loadGoogleMaps() {
  if (mapsPromise) {
    return mapsPromise;
  }

  const apiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return Promise.reject(
      new Error(
        "Missing VITE_GOOGLE_MAPS_API_KEY in client/.env"
      )
    );
  }

  const loader = new Loader({
    apiKey,
    version: "weekly"
  });

  mapsPromise = Promise.all([
    loader.importLibrary("maps"),
    loader.importLibrary("marker"),
    loader.importLibrary("routes")
  ])
    .then(([mapsLib, markerLib, routesLib]) => {
      return {
        google: window.google,

        Map: mapsLib.Map,

        AdvancedMarkerElement:
          markerLib.AdvancedMarkerElement,

        Route: routesLib.Route,

        RouteLabel: routesLib.RouteLabel
      };
    })
    .catch((error) => {
      mapsPromise = null;
      throw error;
    });

  return mapsPromise;
}
"use client"

import { createContext, useContext } from "react"

/** How big the plates of the table are drawn, against the kit's own: what `plates` of the `Table` says (`plateScale`), 1 for a table that says nothing */
export const PlateScaleContext = createContext(1)

/** The size of the plates of the table a `Seat` is drawn on, against the kit's own */
export const usePlateScale = () => useContext(PlateScaleContext)

import { Box } from "@mui/material";

export default function IJSWordmark() {
  return (
    <>
      IJ
      <Box component="span" sx={{ position: "relative", display: "inline-block" }}>
        S
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 64 48"
          style={{
            position: "absolute",
            top: "-0.42em",
            right: "-0.12em",
            width: "0.86em",
            height: "0.86em",
            overflow: "visible",
            transform: "rotate(14deg)",
          }}
        >
          <path
            d="M7 35C11 18 25 7 47 7c-5 9-4 17 6 25L7 35Z"
            fill="#c62828"
            stroke="#8e1b1b"
            strokeWidth="1.5"
          />
          <path
            d="M7 33c15 0 30-4 47-3l3 9c-17-1-34 2-49 3l-1-9Z"
            fill="#fff"
            stroke="#d8dee8"
            strokeWidth="2"
          />
          <circle
            cx="49"
            cy="8"
            r="6"
            fill="#fff"
            stroke="#d8dee8"
            strokeWidth="2"
          />
        </svg>
      </Box>
    </>
  );
}

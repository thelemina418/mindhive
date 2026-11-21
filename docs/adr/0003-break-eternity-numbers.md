# All economy values are break_eternity Decimals from day one

Every economy value (qi, honey, resistance and costs) is a break_eternity.js `Decimal`, accessed through a thin wrapper. We do this from the first commit rather than starting with floats. Flowsynth used floats and failed on any non-finite value, and the planned scaling passes 1e308. Native `BigInt` was rejected because it is integer-only, so multipliers would need fixed-point maths, and it handles exponent-heavy formulas poorly.

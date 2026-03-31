#!/usr/bin/env julia

using DelimitedFiles
using LinearAlgebra
using Printf
using Statistics

function load_points(path::String)
    points = readdlm(path, Float64)

    if ndims(points) != 2 || size(points, 2) != 3
        error("Expected whitespace-delimited x y z columns.")
    end

    return Matrix{Float64}(points)
end

function main()
    if length(ARGS) != 1
        println("usage: julia tools/mesh-metrics.jl path/to/points.xyz")
        exit(1)
    end

    points = load_points(ARGS[1])
    centroid = vec(mean(points, dims = 1))
    centered = points .- centroid'
    covariance = centered' * centered / max(size(points, 1) - 1, 1)

    eigen_result = eigen(Symmetric(covariance))
    order = sortperm(eigen_result.values, rev = true)
    principal_values = eigen_result.values[order]
    principal_axes = eigen_result.vectors[:, order]

    minima = vec(minimum(points, dims = 1))
    maxima = vec(maximum(points, dims = 1))
    spans = maxima - minima

    println("{")
    @printf("  \"samples\": %d,\n", size(points, 1))
    @printf("  \"centroid\": [%.6f, %.6f, %.6f],\n", centroid...)
    @printf("  \"axis_aligned_span\": [%.6f, %.6f, %.6f],\n", spans...)
    @printf(
        "  \"principal_variances\": [%.6f, %.6f, %.6f],\n",
        principal_values[1],
        principal_values[2],
        principal_values[3],
    )
    println("  \"principal_axes\": [")
    for index in 1:3
        vector = principal_axes[:, index]
        suffix = index < 3 ? "," : ""
        @printf("    [%.6f, %.6f, %.6f]%s\n", vector[1], vector[2], vector[3], suffix)
    end
    println("  ]")
    println("}")
end

main()

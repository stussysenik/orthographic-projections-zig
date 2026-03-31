const std = @import("std");

var heap_buffer: [32 * 1024 * 1024]u8 align(16) = undefined;
var heap_offset: usize = 0;

fn alignForward(value: usize, alignment: usize) usize {
    return (value + alignment - 1) & ~(alignment - 1);
}

export fn reset() void {
    heap_offset = 0;
}

export fn alloc(size: usize) usize {
    const start = alignForward(heap_offset, 16);
    if (start + size > heap_buffer.len) return 0;

    heap_offset = start + size;
    return @intFromPtr(&heap_buffer[start]);
}

export fn project_bounds(
    vertices_ptr: usize,
    vertex_float_count: usize,
    axis: u32,
    out_ptr: usize,
) void {
    const out = @as([*]f32, @ptrFromInt(out_ptr));
    if (vertex_float_count < 3) {
        out[0] = 0;
        out[1] = 0;
        out[2] = 0;
        out[3] = 0;
        return;
    }

    const vertices = @as([*]const f32, @ptrFromInt(vertices_ptr));
    const inf = std.math.inf(f32);
    var min_u = inf;
    var max_u = -inf;
    var min_v = inf;
    var max_v = -inf;

    var index: usize = 0;
    while (index + 2 < vertex_float_count) : (index += 3) {
        const x = vertices[index];
        const y = vertices[index + 1];
        const z = vertices[index + 2];

        var u: f32 = x;
        var v: f32 = y;

        switch (axis) {
            1 => {
                u = x;
                v = -z;
            },
            2 => {
                u = -z;
                v = y;
            },
            else => {
                u = x;
                v = y;
            },
        }

        if (u < min_u) min_u = u;
        if (u > max_u) max_u = u;
        if (v < min_v) min_v = v;
        if (v > max_v) max_v = v;
    }

    out[0] = min_u;
    out[1] = max_u;
    out[2] = min_v;
    out[3] = max_v;
}

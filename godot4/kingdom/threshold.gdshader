shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;

// A small camera-facing plane on the existing facade, in doorway coordinates.
// 0 = chained, 1 = dormant, 2 = accessible.
uniform int state = 0;
uniform float phase = 0.0;

void fragment() {
	vec2 p = (UV - 0.5) * vec2(3.6, 4.8);
	float t = phase;
	float breath = 0.5 + 0.5*sin(2.2*t);
	float arch = length(vec2(p.x, min(p.y + 0.76, 0.0))) - 1.0;
	float edge = max(arch, p.y - 1.6 + 0.13*p.x*p.x);
	float inside = 1.0 - smoothstep(-0.12,0.06,edge);
	float halo = exp(-4.3*abs(edge));
	float glow = halo * (0.32 + breath*0.19);
	vec3 brass = vec3(1.0,0.65,0.19);
	vec3 ink = vec3(0.10,0.06,0.075);
	vec3 col = brass;
	float opacity = glow;
	if (state == 2) {
		vec2 q = p*vec2(1.0,0.61);
		float r = length(q);
		float theta = atan(q.y,q.x);
		float spiral = 3.0*theta + 10.0*r - 2.4*t;
		float ribbon = pow(0.5 + 0.5*cos(spiral + sin(5.0*q.y + t)),4.0);
		vec3 veil = mix(vec3(0.065,0.05,0.19),vec3(0.13,0.59,0.89),smoothstep(0.1,1.1,r));
		veil += vec3(0.11,0.39,0.49)*ribbon*smoothstep(0.08,0.9,r);
		veil += vec3(0.62,0.87,1.0)*pow(halo,3.0);
		col = mix(vec3(0.15,0.78,1.0),veil,inside);
		opacity = max(inside,halo*(0.6+0.35*breath));
	} else {
		// Closed garden. The glass remains dark even when the chain drops.
		float panes = abs(fract((p.x+0.25)*2.0)-0.5);
		float ribs = (1.0-smoothstep(0.012,0.051,panes))*inside;
		vec3 glass = mix(ink,vec3(0.09,0.32,0.28),0.48-0.18*p.y);
		col = mix(brass,glass + 0.23*brass*ribs + brass*glow,inside);
		opacity = max(0.85*inside,glow);
	}
	for (int i=0; i<10; i++) {
		float k=float(i);
		float life=fract(k*0.37 + t*(0.13+0.04*sin(k)));
		vec2 mote=vec2(0.85*sin(k*13.4+life*3.1),1.58-life*3.24);
		float d=length(p-mote);
		float spark=sin(life*3.14159)*exp(-23.0*d);
		col += spark*vec3(1.6,1.4,0.9);
		opacity=max(opacity,spark);
	}
	ALBEDO = col;
	ALPHA = opacity;
}

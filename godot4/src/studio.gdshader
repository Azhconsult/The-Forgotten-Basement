shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;
uniform float foot_y = 0.81;
uniform float pair_offset = 0.;
uniform float tilt = 0.3;
void fragment() {
	vec2 p = (UV - vec2(.5,.46))*vec2(1.78,1.);
	p.x=abs(p.x)-pair_offset*1.78;
	float falloff = exp(-3.1*dot(p,p));
	vec3 vellum = mix(vec3(.20,.135,.13),vec3(.92,.693,.45),falloff);
	float grain = fract(52.982*fract(dot(FRAGCOORD.xy,vec2(.06711,.00584))));
	vellum += (grain-.5)*.032;
	vec2 ground = (UV-vec2(.5,foot_y))*vec2(1.,1./(.10+tilt*.46));
	ground.x=abs(ground.x)-pair_offset;
	float d = length(ground);
	vellum *= 1.-.27*exp(-d*d*50.)-.30*exp(-d*d*255.)-.14*(1.-smoothstep(.102,.11,d));
	ALBEDO = vellum;
}

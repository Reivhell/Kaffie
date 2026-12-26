import { Star } from 'lucide-react';
import { TESTIMONIALS } from '../data/menuData';

export function TestimonialsSection() {
  return (
    <section
      aria-label="Testimoni pelanggan"
      className="mx-auto max-w-[1200px] px-6 md:px-10 pb-12 md:pb-16"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {TESTIMONIALS.map((testimonial) => (
          <article
            key={testimonial.id}
            className="flex flex-col justify-between rounded-[20px] bg-[#F6F5F3] p-7 md:p-9"
          >
            <div>
              <div
                className="flex items-center gap-0.5"
                aria-label={`${testimonial.rating} dari 5 bintang`}
              >
                {Array.from({ length: 5 }).map((_, index) => {
                  const filled = index < testimonial.rating;
                  return (
                    <Star
                      key={index}
                      className={`h-4 w-4 ${
                        filled
                          ? 'fill-[#2A1F1B] text-[#2A1F1B]'
                          : 'fill-transparent text-[#2A1F1B]/35'
                      }`}
                      aria-hidden="true"
                    />
                  );
                })}
              </div>

              <blockquote className="mt-4 text-[18px] md:text-[19px] font-bold leading-[1.35] tracking-[-0.015em] text-[#2A1F1B]">
                “{testimonial.quote}”
              </blockquote>
            </div>

            <div className="mt-6 flex items-center gap-3.5">
              <img
                src={testimonial.avatar}
                alt={testimonial.author}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full object-cover bg-[#E5E1DD] shrink-0"
              />
              <div>
                <p className="text-sm font-bold text-[#2A1F1B]">
                  {testimonial.author}
                </p>
                <p className="text-xs text-[#6E6762]">{testimonial.role}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

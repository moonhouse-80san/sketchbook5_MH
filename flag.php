<?php

class IPFlag

{

        public static function getCountryCode(string $ip, bool $hideKR = false)

        {

                $ip2long = ip2long($ip);

                $output = executeQuery('allbandazole.getCountryByIP', ['ip' => $ip2long]);

                if (isset($output->data) && isset($output->data->country) && $output->data->start_ip <= $ip2long) //한국 국기 표시 여부는 스킨 설정(flag_kr)으로 선택
                {
                        if ($hideKR && $output->data->country == 'KR') return; //한국 제외 선택 시 태극기 달지 않기


                        $ipflag = sprintf('<img src="https://flagcdn.com/16x12/%s.png" alt="%s" title="%s">', strtolower($output->data->country), $output->data->country, $output->data->country);

                        return $ipflag;

                }

        }

}